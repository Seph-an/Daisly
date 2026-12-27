import { detectBillingRegion } from './daisly-geolocation';
import kenya from './kenya-ip-ranges.json';
import { createHmac } from 'crypto';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import { PrismaService } from '../prisma.service';
import { DaislyBillingService } from './daisly-billing.service';
import {
  daislyStatus,
  effectiveDaislySubscription,
} from './daisly-entitlement';
import type { User } from '@prisma/client';

const reference = 'daisly-11111111-1111-4111-8111-111111111111';
const paidAt = new Date('2026-01-03T00:00:00Z');
const payment = {
  reference,
  organizationId: 'org',
  email: 'owner@example.test',
  amount: 150000,
  currency: 'KES',
  mode: 'test',
  status: 'pending',
  refundAmount: null,
  refundedAt: null,
  createdAt: paidAt,
  paidAt: null,
  paidThrough: null,
};
const transaction = {
  reference,
  status: 'success',
  amount: 150000,
  currency: 'KES',
  paid_at: paidAt.toISOString(),
  customer: { email: payment.email },
};

describe('Daisly prepaid subscription', () => {
  const db = mockDeep<PrismaService>();
  const service = new DaislyBillingService(db);
  beforeEach(() => {
    vi.stubEnv('DAISLY_BILLING_ENABLED', 'true');
    vi.stubEnv('DAISLY_PAYSTACK_MODE', 'test');
    vi.stubEnv('PAYSTACK_SECRET_KEY', 'sk_test_local_fixture');
    vi.stubEnv('DAISLY_BILLING_START_AT', '');
    db.daislyPayment.findUnique.mockResolvedValue(payment);
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ status: true, data: transaction }))
      )
    );
  });

  it('provides a card-free trial and expires exactly at the boundary', () => {
    const createdAt = new Date('2026-01-01T00:00:00Z');
    expect(
      daislyStatus({ createdAt }, null, new Date('2026-01-03T23:59:59Z')).status
    ).toBe('trial');
    expect(
      daislyStatus({ createdAt }, null, new Date('2026-01-04T00:00:00Z')).status
    ).toBe('expired');
    expect(
      effectiveDaislySubscription({ id: 'org', createdAt: new Date() }, null)
        ?.totalChannels
    ).toBe(3);
  });

  it('selects Kenyan IP ranges and defaults elsewhere to USD', () => {
    const kenyaIp = kenya.ranges['4'][0][0];
    const kenyaV6 = kenya.ranges['6'][0][0];
    expect(detectBillingRegion(`${kenyaIp}, 172.16.0.2`, '172.16.0.3')).toBe(
      'KE'
    );
    expect(
      detectBillingRegion(`${kenyaIp}, 8.8.8.8, 172.16.0.2`, '172.16.0.3')
    ).toBe('GLOBAL');
    expect(detectBillingRegion(kenyaV6)).toBe('KE');
    expect(detectBillingRegion()).toBe('GLOBAL');
  });

  it('gives existing workspaces a fixed launch grace period', () => {
    vi.stubEnv('DAISLY_BILLING_START_AT', '2026-01-01T00:00:00Z');
    expect(
      daislyStatus(
        { createdAt: new Date('2025-01-01') },
        null,
        new Date('2026-01-02')
      ).status
    ).toBe('trial');
  });

  it('cannot redeem a test transaction in live mode', async () => {
    vi.stubEnv('DAISLY_PAYSTACK_MODE', 'live');
    await expect(service.verify(reference, 'org')).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects references from another workspace before contacting Paystack', async () => {
    await expect(service.verify(reference, 'other')).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects a successful transaction with an unexpected amount', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              status: true,
              data: { ...transaction, amount: 1 },
            })
          )
      )
    );
    await expect(service.verify(reference, 'org')).rejects.toThrow(
      'Payment details do not match'
    );
    expect(db.subscription.upsert).not.toHaveBeenCalled();
  });

  it('does not fulfil a pending transaction', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              status: true,
              data: { ...transaction, status: 'pending' },
            })
          )
      )
    );
    expect(await service.verify(reference, 'org')).toEqual({
      status: 'pending',
    });
  });

  it('uses the locked workspace and grants 30 days once', async () => {
    const createdAt = new Date('2026-01-01T00:00:00Z');
    db.organization.update.mockResolvedValue({
      id: 'org',
      createdAt,
      deletedAt: null,
      subscription: null,
    } as never);
    db.daislyPayment.findUniqueOrThrow.mockResolvedValue(payment);
    db.daislyPayment.findMany.mockResolvedValue([
      { ...payment, paidAt, status: 'paid' },
    ]);
    db.$transaction.mockImplementation(async (fn: any) => fn(db));
    const endsAt = new Date('2026-02-03T00:00:00Z');
    expect(await service.verify(reference, 'org')).toEqual({
      status: 'paid',
      endsAt,
    });
    expect(db.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: 'org' },
        update: expect.objectContaining({ paidThrough: endsAt }),
      })
    );
    db.daislyPayment.findUnique.mockResolvedValue({
      ...payment,
      paidAt,
      status: 'paid',
      paidThrough: endsAt,
    });
    expect(await service.verify(reference, 'org')).toEqual({
      status: 'paid',
      endsAt,
    });
    expect(db.subscription.upsert).toHaveBeenCalledTimes(1);
  });

  it('rejects unsigned webhooks and verifies signed success events', async () => {
    const raw = Buffer.from(
      JSON.stringify({ event: 'charge.success', data: { reference } })
    );
    await expect(service.webhook(raw, 'a'.repeat(128))).rejects.toThrow();
    const verify = vi
      .spyOn(service, 'verify')
      .mockResolvedValue({ status: 'paid', endsAt: paidAt });
    const signature = createHmac('sha512', 'sk_test_local_fixture')
      .update(raw)
      .digest('hex');
    expect(await service.webhook(raw, signature)).toEqual({ received: true });
    expect(verify).toHaveBeenCalledWith(reference);
  });

  it('prevents ordinary users and billing viewers from granting access', async () => {
    const ordinary = {
      id: 'other',
      isSuperAdmin: false,
      billingViewer: false,
    } as User;
    await expect(service.list(ordinary, '0')).rejects.toThrow();
    await expect(
      service.grant(
        { ...ordinary, billingViewer: true },
        { email: 'owner@example.test', granted: true }
      )
    ).rejects.toThrow();
  });
});
