import { headers } from 'next/headers';
import { DAISLY_TRIAL_DAYS } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/daisly-entitlement';
import { marketingMetadata, Questions, TrialNote } from '../shared';
import s from '../site.module.css';

export function generateMetadata() {
  return marketingMetadata(
    '/pricing',
    'Pricing',
    'Start a free DaislyPost trial and choose our monthly social scheduling plan.'
  );
}

export default async function Pricing() {
  const request = await headers();
  const backend =
    process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_BACKEND_URL;
  let formatted: string | null = null;
  try {
    const response = await fetch(`${backend}/daisly-pricing`, {
      cache: 'no-store',
      headers: {
        'x-forwarded-for': request.get('x-forwarded-for') || '',
        'x-real-ip': request.get('x-real-ip') || '',
      },
      signal: AbortSignal.timeout(3000),
    });
    if (response.ok) {
      const { amount, currency } = await response.json();
      formatted = new Intl.NumberFormat(
        currency === 'KES' ? 'en-KE' : 'en-US',
        { style: 'currency', currency }
      ).format(amount / 100);
    }
  } catch {
    /* The dashboard can still retrieve a fresh quote once signed in. */
  }
  return (
    <>
      <section className={s.pricing}>
        <p className={s.label}>Pricing</p>
        <h1>
          One plan. <em>Every channel.</em>
        </h1>
        <p className={s.intro}>
          Get started with a {DAISLY_TRIAL_DAYS}-day free trial. No payment
          details needed.
        </p>
        <TrialNote />
        <div
          className={s.plans}
          style={{
            maxWidth: 480,
            marginInline: 'auto',
            gridTemplateColumns: '1fr',
          }}
        >
          <article>
            <h2>Daisly monthly</h2>
            {formatted ? (
              <p>
                <strong>{formatted}</strong> / 30 days
              </p>
            ) : (
              <p>Sign in to see your current regional price.</p>
            )}
            <small>
              Secure payment through Paystack. Renew when you need more time.
            </small>
            <ul>
              <li>10 connected social channels</li>
              <li>Shared team access</li>
              <li>Calendar, publishing and media library</li>
              <li>Analytics on supported networks</li>
              <li>AI writing assistance and automatic drafts</li>
            </ul>
            <a className={s.button} href="/auth">
              Start free trial →
            </a>
          </article>
        </div>
        <div className={s.future}>
          <h2>Explore two service concepts</h2>
          <p>
            WhatsApp account management and a dedicated social media manager are
            under consideration as separate services.
          </p>
          <a href="/features/whatsapp">Try the sample chat →</a>
          <a href="/features/managed-social">Build a sample brief →</a>
        </div>
      </section>
      <Questions
        items={[
          [
            'What is included in my trial?',
            'Connect up to three social channels and schedule up to 30 posts for three days. No payment method is required.',
          ],
          [
            'When will I be charged?',
            'You choose when to pay through Paystack. A payment extends access by 30 days.',
          ],
          [
            'What happens if I do not renew?',
            'Your workspace and payment history remain available. Publishing and paid features pause until you renew.',
          ],
          [
            'Can I renew early?',
            'Yes. Any remaining trial or paid time carries forward.',
          ],
          [
            'What currency will I pay in?',
            process.env.DAISLY_USD_CHECKOUT_ENABLED === 'true'
              ? 'Customers in Kenya pay in Kenyan shillings, and customers elsewhere pay in US dollars.'
              : 'Daisly uses Kenyan shillings for all customers during the initial billing rollout. International customers can pay with the payment methods Paystack supports.',
          ],
        ]}
      />
    </>
  );
}
