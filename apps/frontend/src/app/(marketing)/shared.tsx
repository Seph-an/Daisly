import { daislyBillingEnabled, DAISLY_TRIAL_DAYS } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/daisly-entitlement';
import type { Metadata } from 'next';
import s from './site.module.css';

export function marketingMetadata(path: string, name?: string, summary?: string): Metadata {
  const title = name ? name + ' | DaislyPost' : path === '/'
    ? 'DaislyPost | Social Media Calendar & Post Scheduler'
    : 'Plans & Pricing | DaislyPost Social Media Scheduler';
  const description = summary ?? (path === '/'
    ? 'Plan a week of social content, tailor posts for each network and schedule them from one calendar. Explore DaislyPost with an interactive campaign example.'
    : 'Compare DaislyPost plans by social channels, team access, automation limits and monthly or annual pricing. Find the right fit for your publishing schedule.');
  const base = process.env.FRONTEND_URL || process.env.MAIN_URL;
  const share = {
    title, description,
    images: [{ url: '/digital-daisy.png', width: 512, height: 512, alt: 'DaislyPost' }],
  };
  return {
    title, description,
    applicationName: 'DaislyPost',
    icons: { icon: '/favicon.ico' },
    robots: { index: true, follow: true },
    ...(base && {
      metadataBase: new URL(base),
      alternates: { canonical: path },
      openGraph: { ...share, type: 'website', siteName: 'DaislyPost', url: path },
      twitter: { ...share, card: 'summary' },
    }),
  };
}

export function TrialNote() {
  return process.env.DISABLE_REGISTRATION === 'true' ? (
    <p className={s.note}>New trial registrations are currently closed. Existing members can <a href="/auth/login">sign in</a>.</p>
  ) : daislyBillingEnabled() ? <p className={s.note}>{DAISLY_TRIAL_DAYS}-day free trial · No payment details required.</p> : null;
}

export function Questions({ items }: { items: [string, string][] }) {
  return (
    <section className={s.questions} id="faq">
      <div>
        <p className={s.label}>FAQ</p>
        <h2>Before you start</h2>
      </div>
      <div>
        {items.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
