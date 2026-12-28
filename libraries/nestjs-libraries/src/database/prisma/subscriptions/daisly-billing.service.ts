import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  OnModuleInit,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import { Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import {
  daislyBillingEnabled,
  daislyStatus,
  daislyDefaultPrices,
  daislyPaymentMode,
  trialEnd,
  DAISLY_CHANNELS,
  DAISLY_TIER,
  DAISLY_TRIAL_DAYS,
} from './daisly-entitlement';
import type { BillingRegion } from './daisly-geolocation';

@Injectable()
export class DaislyBillingService implements OnModuleInit {
  constructor(private readonly db: PrismaService) {}

  async onModuleInit() {
    const id = process.env.DAISLY_SUPERADMIN_USER_ID;
    if (!id) return;
    const result = await this.db.user.updateMany({
      where: { id, activated: true, deletedAt: null },
      data: { isSuperAdmin: true },
    });
    if (result.count !== 1)
      throw new Error(
        'Configured Daisly superadmin account does not exist or is inactive.'
      );
  }

  private secret() {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    const mode = daislyPaymentMode();
    if (
      !daislyBillingEnabled(process.env.DAISLY_PAYSTACK_TEST_ORG_ID) ||
      !secret ||
      !['test', 'live'].includes(mode) ||
      !secret.startsWith(`sk_${mode}_`)
    )
      throw new ServiceUnavailableException('Payments are unavailable.');
    return secret;
  }

  async prices() {
    const stored = await this.db.daislyPricing.findUnique({
      where: { id: 'default' },
    });
    return stored
      ? { kesAmount: stored.kesAmount, usdAmount: stored.usdAmount }
      : daislyDefaultPrices();
  }

  private region(
    orgId: string,
    stored: string | null,
    detected: BillingRegion
  ): BillingRegion {
    if (stored === 'KE' || stored === 'GLOBAL') return stored;
    if (
      daislyPaymentMode() === 'test' &&
      orgId === process.env.DAISLY_PAYSTACK_TEST_ORG_ID &&
      process.env.DAISLY_PAYSTACK_TEST_REGION === 'KE'
    )
      return 'KE';
    return detected;
  }

  private checkoutEnabled(currency: string) {
    return (
      currency === 'KES' || process.env.DAISLY_USD_CHECKOUT_ENABLED === 'true'
    );
  }

  private quote(
    prices: { kesAmount: number; usdAmount: number },
    region: BillingRegion
  ) {
    return region === 'GLOBAL' && this.checkoutEnabled('USD')
      ? { amount: prices.usdAmount, currency: 'USD' }
      : { amount: prices.kesAmount, currency: 'KES' };
  }

  async price(region: BillingRegion) {
    const prices = await this.prices();
    return this.quote(prices, region);
  }

  async updatePrices(
    actor: User,
    body: { kesAmount: number; usdAmount: number }
  ) {
    if (!actor.isSuperAdmin) throw new ForbiddenException();
    const { kesAmount, usdAmount } = body;
    if (
      ![kesAmount, usdAmount].every(
        (amount) =>
          Number.isSafeInteger(amount) && amount >= 100 && amount <= 100000000
      )
    )
      throw new BadRequestException(
        'Enter valid prices in minor currency units.'
      );
    return this.db.$transaction(async (tx) => {
      const previous = await tx.daislyPricing.upsert({
        where: { id: 'default' },
        create: { id: 'default', ...daislyDefaultPrices() },
        update: { updatedAt: new Date() },
      });
      const pricing = await tx.daislyPricing.update({
        where: { id: 'default' },
        data: { kesAmount, usdAmount, updatedBy: actor.id },
      });
      await tx.daislyPriceAudit.create({
        data: {
          actorId: actor.id,
          oldKes: previous.kesAmount,
          newKes: kesAmount,
          oldUsd: previous.usdAmount,
          newUsd: usdAmount,
        },
      });
      return { kesAmount: pricing.kesAmount, usdAmount: pricing.usdAmount };
    });
  }

  private async request<T>(path: string, body?: object): Promise<T> {
    const response = await fetch(`https://api.paystack.co${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${this.secret()}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    }).catch(() => {
      throw new ServiceUnavailableException(
        'Payment provider unavailable. Please try again.'
      );
    });
    const result = await response.json();
    if (!response.ok || !result.status)
      throw new ServiceUnavailableException(
        'Payment provider could not complete the request.'
      );
    return result.data;
  }

  async status(
    orgId: string,
    detectedRegion: BillingRegion = 'GLOBAL',
    includePayments = true
  ) {
    const org = await this.db.organization.findFirst({
      where: { id: orgId, deletedAt: null },
      include: { subscription: true },
    });
    if (!org) throw new NotFoundException();
    const region = this.region(orgId, org.billingRegion, detectedRegion);
    const price = await this.price(region);
    return {
      enabled: daislyBillingEnabled(orgId),
      region,
      checkoutAvailable:
        daislyBillingEnabled(orgId) &&
        this.checkoutEnabled(price.currency) &&
        !!process.env.PAYSTACK_SECRET_KEY &&
        process.env.PAYSTACK_SECRET_KEY.startsWith(
          `sk_${daislyPaymentMode()}_`
        ),
      ...(daislyBillingEnabled(orgId)
        ? daislyStatus(org, org.subscription)
        : { status: 'unmanaged', endsAt: null }),
      ...price,
      mode: daislyPaymentMode(),
      trialDays: DAISLY_TRIAL_DAYS,
      name: org.name,
      payments: !includePayments ? [] : await this.db.daislyPayment.findMany({
        where: { organizationId: orgId, mode: daislyPaymentMode() },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          reference: true,
          amount: true,
          currency: true,
          paidAt: true,
          paidThrough: true,
          status: true,
          createdAt: true,
          refundAmount: true,
        },
      }),
    };
  }

  async checkout(
    orgId: string,
    email: string,
    detectedRegion: BillingRegion = 'GLOBAL',
    expected?: { amount: number; currency: string }
  ) {
    if (!daislyBillingEnabled(orgId))
      throw new ServiceUnavailableException('Payments are unavailable.');
    this.secret();
    const reference = `daisly-${randomUUID()}`;
    const price = await this.db.$transaction(async (tx) => {
      const org = await tx.organization.update({
        where: { id: orgId },
        data: { updatedAt: new Date() },
        include: { subscription: true },
      });
      if (org.deletedAt) throw new NotFoundException();
      if (
        org.subscription &&
        (org.subscription.provider !== 'paystack' ||
          org.subscription.isLifetime)
      )
        throw new ConflictException(
          'This workspace already has a managed subscription.'
        );
      const region = this.region(orgId, org.billingRegion, detectedRegion);
      const prices =
        (await tx.daislyPricing.findUnique({ where: { id: 'default' } })) ||
        daislyDefaultPrices();
      const price = this.quote(prices, region);
      if (!this.checkoutEnabled(price.currency))
        throw new ServiceUnavailableException(
          'USD checkout is not yet available.'
        );
      if (
        expected &&
        (expected.amount !== price.amount ||
          expected.currency !== price.currency)
      )
        throw new ConflictException(
          'The price has changed. Refresh billing and try again.'
        );
      if (!org.billingRegion)
        await tx.organization.update({
          where: { id: orgId },
          data: { billingRegion: region },
        });
      await tx.daislyPayment.create({
        data: {
          reference,
          organizationId: orgId,
          email,
          mode: daislyPaymentMode(),
          ...price,
        },
      });
      return price;
    });
    const result = await this.request<{
      authorization_url: string;
      reference: string;
    }>('/transaction/initialize', {
      ...price,
      reference,
      email,
      callback_url: `${process.env.FRONTEND_URL}/billing?paystack_reference=${reference}`,
    });
    if (
      result.reference !== reference ||
      new URL(result.authorization_url).origin !==
        'https://checkout.paystack.com'
    )
      throw new ServiceUnavailableException('Invalid checkout response.');
    return { url: result.authorization_url };
  }

  async verify(reference: string, orgId?: string) {
    if (!/^daisly-[0-9a-f-]{36}$/.test(reference))
      throw new BadRequestException('Invalid payment reference.');
    const payment = await this.db.daislyPayment.findUnique({
      where: { reference },
    });
    if (
      !payment ||
      payment.mode !== daislyPaymentMode() ||
      !daislyBillingEnabled(payment.organizationId) ||
      (orgId && orgId !== payment.organizationId)
    )
      throw new NotFoundException();
    if (payment.paidAt || payment.status === 'refunded')
      return { status: payment.status, endsAt: payment.paidThrough };
    const transaction = await this.request<{
      status: string;
      reference: string;
      amount: number;
      currency: string;
      paid_at: string;
      customer: { email: string };
    }>(`/transaction/verify/${reference}`);
    if (transaction.status !== 'success') {
      const status = ['failed', 'abandoned', 'reversed'].includes(
        transaction.status
      )
        ? 'failed'
        : 'pending';
      await this.db.daislyPayment.updateMany({
        where: { reference, paidAt: null },
        data: { status },
      });
      return { status };
    }
    if (
      transaction.reference !== reference ||
      transaction.amount !== payment.amount ||
      transaction.currency !== payment.currency ||
      transaction.customer?.email.toLowerCase() !== payment.email.toLowerCase()
    )
      throw new BadRequestException('Payment details do not match.');
    const paidAt = new Date(transaction.paid_at);
    if (!Number.isFinite(paidAt.getTime()))
      throw new BadRequestException('Invalid payment timestamp.');

    return this.db.$transaction(async (tx) => {
      // Lock the workspace before updating the ledger or entitlement. Distinct
      // payments extend the balance; repeated callbacks cannot extend it twice.
      const org = await tx.organization.update({
        where: { id: payment.organizationId },
        data: { updatedAt: new Date() },
        include: { subscription: true },
      });
      const current = await tx.daislyPayment.findUniqueOrThrow({
        where: { reference },
      });
      if (current.paidAt || current.status === 'refunded')
        return { status: current.status, endsAt: current.paidThrough };
      if (
        org.deletedAt ||
        (org.subscription &&
          (org.subscription.provider !== 'paystack' ||
            org.subscription.isLifetime))
      )
        throw new ConflictException('Workspace subscription has changed.');
      await tx.daislyPayment.update({
        where: { reference },
        data: { paidAt, status: 'paid' },
      });
      const endsAt = await this.recalculate(
        tx,
        org.id,
        org.createdAt,
        reference
      );
      await tx.organization.update({
        where: { id: org.id },
        data: { isTrailing: false, allowTrial: false },
      });
      return { status: 'paid', endsAt };
    });
  }

  private async recalculate(
    tx: Pick<PrismaService, 'subscription' | 'daislyPayment'>,
    orgId: string,
    createdAt: Date,
    identifier: string
  ) {
    const payments = await tx.daislyPayment.findMany({
      where: {
        organizationId: orgId,
        mode: daislyPaymentMode(),
        paidAt: { not: null },
        status: 'paid',
      },
      orderBy: [{ paidAt: 'asc' }, { reference: 'asc' }],
    });
    let endsAt = trialEnd(createdAt);
    if (!payments.length) {
      await tx.subscription.deleteMany({
        where: {
          organizationId: orgId,
          provider: 'paystack',
          paymentMode: daislyPaymentMode(),
        },
      });
      return endsAt;
    }
    for (const payment of payments) {
      endsAt = new Date(
        Math.max(endsAt.getTime(), payment.paidAt!.getTime()) + 30 * 86400000
      );
      await tx.daislyPayment.update({
        where: { reference: payment.reference },
        data: { paidThrough: endsAt },
      });
    }
    const data = {
      provider: 'paystack',
      subscriptionTier: DAISLY_TIER,
      period: 'MONTHLY' as const,
      totalChannels: DAISLY_CHANNELS,
      paidThrough: endsAt,
      paymentMode: daislyPaymentMode(),
      identifier,
      deletedAt: null,
    };
    await tx.subscription.upsert({
      where: { organizationId: orgId },
      create: { organizationId: orgId, ...data },
      update: data,
    });
    return endsAt;
  }

  private async refund(data: {
    transaction_reference?: string;
    amount?: string | number;
    currency?: string;
    status?: string;
  }) {
    if (
      !data.transaction_reference?.startsWith('daisly-') ||
      data.status !== 'processed'
    )
      return;
    const payment = await this.db.daislyPayment.findUnique({
      where: { reference: data.transaction_reference },
    });
    const amount = Number(data.amount);
    if (
      !payment ||
      payment.mode !== daislyPaymentMode() ||
      payment.currency !== data.currency ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      amount > payment.amount
    )
      return;
    await this.db.$transaction(async (tx) => {
      const org = await tx.organization.update({
        where: { id: payment.organizationId },
        data: { updatedAt: new Date() },
        include: { subscription: true },
      });
      const current = await tx.daislyPayment.findUniqueOrThrow({
        where: { reference: payment.reference },
      });
      if (current.status === 'refunded') return;
      const full = amount === payment.amount;
      await tx.daislyPayment.update({
        where: { reference: payment.reference },
        data: {
          refundAmount: amount,
          refundedAt: new Date(),
          ...(full ? { status: 'refunded' } : {}),
        },
      });
      if (
        full &&
        org.subscription?.provider === 'paystack' &&
        org.subscription.paymentMode === daislyPaymentMode()
      )
        await this.recalculate(tx, org.id, org.createdAt, payment.reference);
    });
  }

  async webhook(
    raw: Buffer | undefined,
    signature: string | string[] | undefined
  ) {
    const secret = this.secret();
    if (
      !raw ||
      typeof signature !== 'string' ||
      !/^[a-f0-9]{128}$/i.test(signature)
    )
      throw new ForbiddenException();
    const expected = createHmac('sha512', secret).update(raw).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, 'hex')))
      throw new ForbiddenException();
    const event = JSON.parse(raw.toString());
    if (
      event.event === 'charge.success' &&
      typeof event.data?.reference === 'string' &&
      event.data.reference.startsWith('daisly-')
    ) {
      const payment = await this.db.daislyPayment.findUnique({
        where: { reference: event.data.reference },
      });
      if (
        payment &&
        daislyBillingEnabled(payment.organizationId) &&
        payment.mode === daislyPaymentMode()
      )
        await this.verify(event.data.reference);
    }
    if (event.event === 'refund.processed') await this.refund(event.data);
    return { received: true };
  }

  async list(user: User, page: string, search?: string) {
    if (!user.isSuperAdmin && !user.billingViewer)
      throw new ForbiddenException();
    const index = Number(page || 0);
    if (!Number.isSafeInteger(index) || index < 0 || index > 10000)
      throw new BadRequestException('Invalid page.');
    const query = typeof search === 'string' ? search.trim().slice(0, 100) : '';
    const where: Prisma.OrganizationWhereInput = {
      deletedAt: null,
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              {
                users: {
                  some: {
                    user: { email: { contains: query, mode: 'insensitive' } },
                  },
                },
              },
            ],
          }
        : {}),
    };
    const mode = daislyPaymentMode();
    const [total, organizations, paymentTotals, audit] = await Promise.all([
      this.db.organization.count({ where }),
      this.db.organization.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: index * 50,
        take: 50,
        select: {
          id: true,
          name: true,
          createdAt: true,
          billingRegion: true,
          subscription: true,
          users: {
            where: { role: 'SUPERADMIN' },
            select: { user: { select: { email: true } } },
          },
          daislyPayments: {
            where: { mode: daislyPaymentMode() },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              paidAt: true,
              amount: true,
              currency: true,
              status: true,
              refundAmount: true,
            },
          },
        },
      }),
      this.db.daislyPayment.groupBy({
        by: ['currency', 'status'],
        where: { mode },
        _sum: { amount: true },
        _count: true,
      }),
      user.isSuperAdmin
        ? this.db.billingAccessAudit.findMany({
            orderBy: { createdAt: 'desc' },
            take: 30,
          })
        : Promise.resolve([]),
    ]);
    const auditUsers = audit.length
      ? await this.db.user.findMany({
          where: {
            id: {
              in: [
                ...new Set(
                  audit.flatMap((event) => [event.actorId, event.targetId])
                ),
              ],
            },
          },
          select: { id: true, email: true },
        })
      : [];
    const auditEmails = new Map(
      auditUsers.map((user) => [user.id, user.email])
    );
    return {
      total,
      page: index,
      mode,
      usdCheckoutEnabled: this.checkoutEnabled('USD'),
      canGrant: user.isSuperAdmin,
      prices: await this.prices(),
      priceAudit: user.isSuperAdmin
        ? await this.db.daislyPriceAudit.findMany({
            orderBy: { createdAt: 'desc' },
            take: 20,
          })
        : [],
      paymentTotals: paymentTotals.map((row) => ({
        currency: row.currency,
        status: row.status,
        amount: row._sum.amount || 0,
        count: row._count,
      })),
      audit: audit.map((event) => ({
        id: event.id,
        actor: auditEmails.get(event.actorId) || event.actorId,
        target: auditEmails.get(event.targetId) || event.targetId,
        granted: event.granted,
        createdAt: event.createdAt,
      })),
      organizations: organizations.map(
        ({ subscription, users, daislyPayments, ...org }) => ({
          ...org,
          ...(daislyBillingEnabled(org.id)
            ? daislyStatus(org, subscription)
            : { status: 'unmanaged', endsAt: null }),
          owners: users.map(({ user }) => user.email),
          latestPayment: daislyPayments[0] || null,
        })
      ),
      viewers: user.isSuperAdmin
        ? await this.db.user.findMany({
            where: { billingViewer: true, deletedAt: null },
            select: { email: true },
          })
        : [],
    };
  }

  async grant(actor: User, body: { email: string; granted: boolean }) {
    if (!actor.isSuperAdmin) throw new ForbiddenException();
    if (typeof body.email !== 'string' || typeof body.granted !== 'boolean')
      throw new BadRequestException('Email and access decision required.');
    const users = await this.db.user.findMany({
      where: {
        email: { equals: body.email.trim(), mode: 'insensitive' },
        deletedAt: null,
        activated: true,
      },
      select: { id: true },
    });
    if (users.length !== 1)
      throw new BadRequestException('Email must identify one active account.');
    await this.db.$transaction([
      this.db.user.update({
        where: { id: users[0].id },
        data: { billingViewer: body.granted },
      }),
      this.db.billingAccessAudit.create({
        data: {
          actorId: actor.id,
          targetId: users[0].id,
          granted: body.granted,
        },
      }),
    ]);
    return { granted: body.granted };
  }
}
