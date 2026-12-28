import { DaislyBilling } from '@gitroom/frontend/components/billing/daisly-billing';
export const dynamic = 'force-dynamic';
import { BillingComponent } from '@gitroom/frontend/components/billing/billing.component';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Billing',
};
export default async function Page() {
  return process.env.STRIPE_PUBLISHABLE_KEY ? (
    <div className="bg-newBgColorInner flex-1 flex-col flex p-[20px] gap-[12px]">
      <BillingComponent />
    </div>
  ) : (
    <DaislyBilling />
  );
}
