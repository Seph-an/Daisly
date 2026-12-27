import { createHmac, randomUUID } from 'crypto';
import { PrismaClient } from '@prisma/client';
import { describe, it, expect, vi } from 'vitest';
import { PrismaService } from '../prisma.service';
import { DaislyBillingService } from './daisly-billing.service';

const testUrl = process.env.DAISLY_TEST_DATABASE_URL;
describe.skipIf(!testUrl)(
  'Daisly billing persistence with a dedicated database',
  () => {
    it('serializes simultaneous callbacks and distinct renewals, and audits delegated access', async () => {
      const db = new PrismaClient({ datasourceUrl: testUrl });
      const service = new DaislyBillingService(db as PrismaService);
      const email = `billing-${randomUUID()}@example.test`;
      const viewerEmail = `viewer-${randomUUID()}@example.test`;
      const admin = await db.user.create({
        data: { email, providerName: 'LOCAL', timezone: 0, isSuperAdmin: true },
      });
      const viewer = await db.user.create({
        data: { email: viewerEmail, providerName: 'LOCAL', timezone: 0 },
      });
      const org = await db.organization.create({ data: { name: email } });
      try {
        vi.stubEnv('DAISLY_BILLING_ENABLED', 'true');
        vi.stubEnv('DAISLY_BILLING_START_AT', '');
        vi.stubEnv('DAISLY_PAYSTACK_MODE', 'test');
        vi.stubEnv('PAYSTACK_SECRET_KEY', 'sk_test_local_fixture');
        const references = [`daisly-${randomUUID()}`, `daisly-${randomUUID()}`];
        for (const reference of references)
          await db.daislyPayment.create({
            data: {
              reference,
              organizationId: org.id,
              email,
              amount: 150000,
              currency: 'KES',
            },
          });
        const paid = new Date();
        vi.stubGlobal(
          'fetch',
          vi.fn(
            async (url: string) =>
              new Response(
                JSON.stringify({
                  status: true,
                  data: {
                    reference: url.split('/').pop(),
                    status: 'success',
                    amount: 150000,
                    currency: 'KES',
                    customer: { email },
                    paid_at: paid.toISOString(),
                  },
                })
              )
          )
        );
        await Promise.all([
          service.verify(references[0], org.id),
          service.verify(references[0], org.id),
          service.verify(references[1], org.id),
        ]);
        const result = await db.subscription.findUniqueOrThrow({
          where: { organizationId: org.id },
        });
        expect(result.paidThrough?.getTime()).toBe(
          org.createdAt.getTime() + 63 * 86400000
        );
        expect(
          await db.daislyPayment.count({
            where: { organizationId: org.id, paidAt: { not: null } },
          })
        ).toBe(2);
        const raw = Buffer.from(
          JSON.stringify({
            event: 'refund.processed',
            data: {
              transaction_reference: references[0],
              amount: 150000,
              currency: 'KES',
              status: 'processed',
            },
          })
        );
        const signature = createHmac('sha512', 'sk_test_local_fixture')
          .update(raw)
          .digest('hex');
        await Promise.all([
          service.webhook(raw, signature),
          service.webhook(raw, signature),
        ]);
        const refunded = await db.subscription.findUniqueOrThrow({
          where: { organizationId: org.id },
        });
        expect(refunded.paidThrough?.getTime()).toBe(
          org.createdAt.getTime() + 33 * 86400000
        );
        expect((await service.verify(references[0], org.id)).status).toBe(
          'refunded'
        );
        const previous = await service.prices();
        expect(
          await service.updatePrices(admin, {
            kesAmount: 160000,
            usdAmount: 1500,
          })
        ).toEqual({ kesAmount: 160000, usdAmount: 1500 });
        expect(await service.price('KE')).toEqual({
          amount: 160000,
          currency: 'KES',
        });
        vi.stubEnv('DAISLY_USD_CHECKOUT_ENABLED', 'true');
        expect(await service.price('GLOBAL')).toEqual({
          amount: 1500,
          currency: 'USD',
        });
        vi.stubEnv('DAISLY_USD_CHECKOUT_ENABLED', 'false');
        expect(await service.price('GLOBAL')).toEqual({
          amount: 160000,
          currency: 'KES',
        });
        await expect(
          service.updatePrices(viewer, { kesAmount: 100, usdAmount: 100 })
        ).rejects.toThrow();
        await service.updatePrices(admin, previous);
        await service.grant(admin, { email: viewerEmail, granted: true });
        const allowed = await db.user.findUniqueOrThrow({
          where: { id: viewer.id },
        });
        expect(allowed.billingViewer).toBe(true);
        expect((await service.list(allowed, '0')).canGrant).toBe(false);
        await service.grant(admin, { email: viewerEmail, granted: false });
        expect(
          (await db.user.findUniqueOrThrow({ where: { id: viewer.id } }))
            .billingViewer
        ).toBe(false);
        expect(
          await db.billingAccessAudit.count({
            where: { targetId: viewer.id, actorId: admin.id },
          })
        ).toBe(2);
      } finally {
        await db.daislyPriceAudit.deleteMany({ where: { actorId: admin.id } });
        await db.billingAccessAudit.deleteMany({
          where: { actorId: admin.id, targetId: viewer.id },
        });
        await db.daislyPayment.deleteMany({
          where: { organizationId: org.id },
        });
        await db.subscription.deleteMany({ where: { organizationId: org.id } });
        await db.organization.delete({ where: { id: org.id } });
        await db.user.deleteMany({
          where: { id: { in: [admin.id, viewer.id] } },
        });
        await db.$disconnect();
      }
    });
  }
);
