import { Organization, Subscription } from '@prisma/client';

export const daislyBillingEnabled = (orgId?: string) =>
  process.env.DAISLY_BILLING_ENABLED === 'true' ||
  (!!orgId &&
    process.env.DAISLY_PAYSTACK_MODE === 'test' &&
    orgId === process.env.DAISLY_PAYSTACK_TEST_ORG_ID);
export const billingEnforced = (orgId?: string) =>
  daislyBillingEnabled(orgId) || !!process.env.STRIPE_PUBLISHABLE_KEY;
export const DAISLY_TRIAL_DAYS = 3;
export const DAISLY_TIER = 'TEAM' as const;
export const DAISLY_CHANNELS = 10;
export const DAISLY_TRIAL_CHANNELS = 3;
export const daislyPaymentMode = () =>
  process.env.DAISLY_PAYSTACK_MODE || 'test';

export function daislyDefaultPrices() {
  const kesAmount = Number(process.env.DAISLY_KES_AMOUNT || '150000');
  const usdAmount = Number(process.env.DAISLY_USD_AMOUNT || '1400');
  if (
    ![kesAmount, usdAmount].every(
      (amount) =>
        Number.isSafeInteger(amount) && amount > 0 && amount <= 100000000
    )
  )
    throw new Error('Invalid billing configuration.');
  return { kesAmount, usdAmount };
}

export function trialEnd(createdAt: Date) {
  const launch = Date.parse(process.env.DAISLY_BILLING_START_AT || '');
  const start = Math.max(
    createdAt.getTime(),
    Number.isFinite(launch) ? launch : 0
  );
  return new Date(start + DAISLY_TRIAL_DAYS * 86400000);
}

export function daislyStatus(
  org: Pick<Organization, 'createdAt'>,
  subscription: Pick<
    Subscription,
    'provider' | 'paidThrough' | 'isLifetime' | 'deletedAt' | 'paymentMode'
  > | null,
  now = new Date()
) {
  if (
    subscription?.provider === 'paystack' &&
    subscription.paymentMode !== daislyPaymentMode()
  )
    subscription = null;
  if (subscription?.provider === 'paystack' && subscription.deletedAt)
    return { status: 'expired', endsAt: subscription.paidThrough };
  if (subscription && !subscription.deletedAt) {
    if (subscription.provider !== 'paystack' || subscription.isLifetime) {
      return { status: 'active', endsAt: null };
    }
    return {
      status:
        subscription.paidThrough && subscription.paidThrough > now
          ? 'active'
          : 'expired',
      endsAt: subscription.paidThrough,
    };
  }
  const endsAt = trialEnd(org.createdAt);
  return { status: endsAt > now ? 'trial' : 'expired', endsAt };
}

export function effectiveDaislySubscription(
  org: Pick<Organization, 'id' | 'createdAt'>,
  subscription: Subscription | null
): Subscription | null {
  if (!daislyBillingEnabled(org.id)) return subscription;
  const { status, endsAt } = daislyStatus(org, subscription);
  if (status === 'expired') return null;
  if (status === 'active') return subscription;
  return {
    id: `trial-${org.id}`,
    organizationId: org.id,
    subscriptionTier: 'STANDARD',
    provider: 'daisly-trial',
    identifier: null,
    cancelAt: null,
    paidThrough: endsAt,
    paymentMode: null,
    period: 'MONTHLY',
    totalChannels: DAISLY_TRIAL_CHANNELS,
    isLifetime: false,
    createdAt: org.createdAt,
    updatedAt: org.createdAt,
    deletedAt: null,
  };
}
