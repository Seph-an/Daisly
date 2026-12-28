'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import styles from './daisly-billing.module.css';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useUser } from '@gitroom/frontend/components/layout/user.context';

type Payment = {
  reference: string;
  amount: number;
  currency: string;
  paidAt: string | null;
  paidThrough: string | null;
  status: string;
  createdAt: string;
  refundAmount: number | null;
};
type Billing = {
  enabled: boolean;
  checkoutAvailable: boolean;
  name: string;
  status: string;
  endsAt: string | null;
  amount: number;
  currency: string;
  trialDays: number;
  mode: string;
  payments: Payment[];
};
const money = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(
    amount / 100
  );
const date = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' })
    : '—';
const labels: Record<string, string> = {
  trial: 'Free trial',
  active: 'Active subscription',
  expired: 'Subscription expired',
  unmanaged: 'Free access',
};
type IconName =
  | 'workspace'
  | 'card'
  | 'chart'
  | 'receipt'
  | 'check'
  | 'clock'
  | 'shield'
  | 'search'
  | 'arrow'
  | 'info'
  | 'chevron'
  | 'users';
const iconPaths: Record<IconName, string> = {
  workspace:
    'M3 9h18M5 9V5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v4M5 9v10h14V9M9 19v-5h6v5',
  card: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
  chart: 'M4 19V5M4 19h16M8 15v-4M12 15V7M16 15v-6',
  receipt:
    'M6 3l2 2 2-2 2 2 2-2 2 2 2-2v18l-2-2-2 2-2-2-2 2-2-2-2 2zM9 9h6M9 13h6',
  check: 'm5 12 4 4L19 6',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2',
  shield: 'M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6zM9 12l2 2 4-4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5m0-8h.01',
  chevron: 'm9 6 6 6-6 6',
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-4m-2-12a4 4 0 0 1 0 8',
};
function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}
function IconBox({ name }: { name: IconName }) {
  return (
    <span className={styles.iconBox}>
      <Icon name={name} />
    </span>
  );
}
const statusTone = (status: string) =>
  ['active', 'paid'].includes(status)
    ? 'green'
    : ['trial', 'pending'].includes(status)
    ? 'amber'
    : ['expired', 'failed', 'refunded'].includes(status)
    ? 'red'
    : 'neutral';
function Status({ status }: { status: string }) {
  return (
    <span className={styles.status} data-tone={statusTone(status)}>
      <span className={styles.statusDot} />
      {labels[status] || status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
function Notice({
  children,
  warning,
}: {
  children: React.ReactNode;
  warning?: boolean;
}) {
  return (
    <div className={styles.notice} data-tone={warning ? 'amber' : undefined}>
      <Icon name="info" />
      <span>{children}</span>
    </div>
  );
}
function Empty({
  title,
  description,
  icon = 'receipt',
}: {
  title: string;
  description: string;
  icon?: IconName;
}) {
  return (
    <div className={styles.empty}>
      <IconBox name={icon} />
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export function DaislyBillingBanner() {
  const user = useUser();
  const fetch = useFetch();
  const pathname = usePathname();
  const { data } = useSWR<Billing>(
    user?.orgId ? '/daisly-billing' : null,
    async (path: string) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error('Unable to load subscription');
      return response.json();
    },
    { refreshInterval: 60000 }
  );
  return (
    <div className={styles.banner}>
      <div className={styles.workspace}>
        <IconBox name="workspace" />
        <div className={styles.workspaceText}>
          <strong>{user?.organizationName}</strong>
          <small>Workspace</small>
        </div>
      </div>
      <div className={styles.bannerActions}>
        {user?.orgId && (
          <Link
            href="/billing"
            className={styles.navLink}
            aria-current={pathname === '/billing' ? 'page' : undefined}
          >
            <Icon name="card" />
            <span className={styles.navLabel}>
              <strong>
                {data ? labels[data.status] || data.status : 'My subscription'}
              </strong>
              {data?.endsAt && <small>Through {date(data.endsAt)}</small>}
            </span>
            <Icon name="chevron" />
          </Link>
        )}
        {(user?.isSuperAdmin || user?.billingViewer) && !user?.impersonate && (
          <Link
            href="/billing/admin"
            className={styles.navLink}
            aria-current={pathname === '/billing/admin' ? 'page' : undefined}
          >
            <Icon name="chart" />
            <strong>Billing administration</strong>
            <Icon name="arrow" />
          </Link>
        )}
      </div>
    </div>
  );
}

export function DaislyBilling() {
  const fetch = useFetch();
  const user = useUser();
  const canPay =
    !user?.impersonate &&
    (user?.role === 'SUPERADMIN' || user?.role === 'ADMIN');
  const params = useSearchParams();
  const reference = params.get('paystack_reference');
  const { data, error, mutate } = useSWR<Billing>(
    '/daisly-billing',
    async (path: string) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error('Unable to load billing');
      return response.json();
    }
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function verify(paymentReference = reference) {
    if (!paymentReference) return;
    setBusy(true);
    try {
      const response = await fetch(
        `/daisly-billing/verify/${encodeURIComponent(paymentReference)}`,
        { method: 'POST' }
      );
      if (!response.ok)
        throw new Error('Unable to verify payment. Please try again.');
      const result = await response.json();
      if (result.status === 'paid') {
        setMessage('Payment confirmed. Your subscription has been updated.');
        await mutate();
        window.history.replaceState(null, '', '/billing');
        window.location.reload();
      } else if (result.status === 'failed' || result.status === 'refunded')
        setMessage(`Payment ${result.status}. You can start a new checkout.`);
      else setMessage('Payment is still pending. Check again in a moment.');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (canPay && reference) void verify();
  }, [reference, canPay]);
  async function checkout() {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/daisly-billing/checkout', {
        method: 'POST',
        body: JSON.stringify({
          amount: data?.amount,
          currency: data?.currency,
        }),
      });
      if (response.status === 409) {
        await mutate();
        throw new Error(
          'Your quote has changed. Check the updated price and try again.'
        );
      }
      if (!response.ok)
        throw new Error('Could not start checkout. Please try again.');
      const result = await response.json();
      window.location.assign(result.url);
    } catch (e) {
      setMessage((e as Error).message);
      setBusy(false);
    }
  }
  if (error)
    return (
      <section className={styles.surface}>
        <div className={styles.loading} role="alert">
          Billing is temporarily unavailable.
        </div>
      </section>
    );
  if (!data)
    return (
      <section className={styles.surface}>
        <div className={styles.loading} role="status">
          Loading subscription…
        </div>
      </section>
    );
  const trial = data.status === 'trial';
  const paid = data.status === 'active';
  return (
    <section className={styles.surface}>
      <div className={`${styles.content} ${styles.customer}`}>
        <header className={styles.pageHeading}>
          <div>
            <h1>Subscription</h1>
            <p>Your plan and payment history for {data.name}.</p>
          </div>
          {data.enabled && data.mode === 'test' && (
            <Status status="test payment mode" />
          )}
        </header>
        <div className={styles.hero}>
          <article className={`${styles.card} ${styles.planCard}`}>
            <div className={styles.cardHeading}>
              <div className={styles.planName}>
                <IconBox name="card" />
                <div>
                  <h2>Daisly monthly</h2>
                  <p>30-day renewable plan</p>
                </div>
              </div>
              <Status status={data.status} />
            </div>
            <div className={styles.price}>
              <strong>{money(data.amount, data.currency)}</strong>
              <span> / 30 days</span>
            </div>
            <p className={styles.priceNote}>
              {data.enabled
                ? 'Renew at your convenience. Any remaining access carries forward when you renew early.'
                : 'You currently have complimentary access. Paid subscriptions will open when billing launches.'}
            </p>
            {canPay && (
              <button
                className={styles.primary}
                disabled={busy || !data.checkoutAvailable}
                onClick={checkout}
              >
                <Icon name="card" />
                {busy
                  ? 'Please wait…'
                  : paid
                  ? 'Extend subscription'
                  : 'Subscribe with Paystack'}
                <Icon name="arrow" />
              </button>
            )}
            {!canPay && (
              <Notice>Ask a workspace administrator to manage payments.</Notice>
            )}
            {canPay && data.enabled && !data.checkoutAvailable && (
              <Notice warning>Checkout is temporarily unavailable.</Notice>
            )}
            {canPay && reference && (
              <button
                disabled={busy}
                onClick={() => verify()}
                className={styles.secondary}
              >
                Verify payment again
              </button>
            )}
            <div className={styles.planFoot}>
              <Icon name="shield" /> Secure checkout by Paystack <span>·</span>{' '}
              No automatic charges
            </div>
          </article>
          <article className={`${styles.card} ${styles.accessCard}`}>
            <div className={styles.cardHeading}>
              <div>
                <h2>Workspace access</h2>
                <p>Current access and plan features</p>
              </div>
              <IconBox name="clock" />
            </div>
            <div className={styles.accessDetail}>
              <span>{trial ? 'Free trial ends' : 'Access through'}</span>
              <strong>
                {data.endsAt
                  ? date(data.endsAt)
                  : data.enabled
                  ? 'No expiry recorded'
                  : 'Free access during rollout'}
              </strong>
            </div>
            <ul className={styles.benefits}>
              <li>
                <Icon name="check" />
                {trial
                  ? '3 connected social channels during trial'
                  : '10 connected social channels on paid plan'}
              </li>
              <li>
                <Icon name="check" />
                {trial
                  ? 'Up to 30 scheduled posts during trial'
                  : 'Social calendar and post scheduling'}
              </li>
              <li>
                <Icon name="check" />
                {trial
                  ? 'No payment details required'
                  : 'Team collaboration and analytics'}
              </li>
            </ul>
          </article>
        </div>
        {message && (
          <div role="status" className={styles.feedback}>
            {message}
          </div>
        )}
        {canPay && (
          <section className={`${styles.card} ${styles.tableCard}`}>
            <header className={styles.cardHeading}>
              <div>
                <h2>Payment history</h2>
                <p>Track payments and subscription renewals.</p>
              </div>
              <IconBox name="receipt" />
            </header>
            {data.payments.length === 0 ? (
              <Empty
                title="No payments yet"
                description="Your completed payments and receipts will appear here when you subscribe."
              />
            ) : (
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      {[
                        'Date',
                        'Reference',
                        'Amount',
                        'Status',
                        'Access through',
                      ].map((label) => (
                        <th key={label} scope="col">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((payment) => (
                      <tr key={payment.reference}>
                        <td>{date(payment.paidAt || payment.createdAt)}</td>
                        <td>
                          <span className={styles.reference}>
                            {payment.reference}
                          </span>
                        </td>
                        <td className={styles.amount}>
                          <strong>
                            {money(payment.amount, payment.currency)}
                          </strong>
                          {payment.refundAmount &&
                          payment.status !== 'refunded' ? (
                            <small>
                              Refunded{' '}
                              {money(payment.refundAmount, payment.currency)}
                            </small>
                          ) : null}
                        </td>
                        <td>
                          <Status status={payment.status} />
                        </td>
                        <td>
                          {date(payment.paidThrough)}
                          {payment.status === 'pending' && (
                            <button
                              className={styles.textButton}
                              disabled={busy}
                              onClick={() => verify(payment.reference)}
                            >
                              Check payment
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </section>
  );
}

type AdminData = {
  usdCheckoutEnabled: boolean;
  total: number;
  page: number;
  mode: string;
  paymentTotals: {
    currency: string;
    status: string;
    amount: number;
    count: number;
  }[];
  audit: {
    id: string;
    actor: string;
    target: string;
    granted: boolean;
    createdAt: string;
  }[];
  canGrant: boolean;
  prices: { kesAmount: number; usdAmount: number };
  priceAudit: {
    id: string;
    createdAt: string;
    oldKes: number;
    newKes: number;
    oldUsd: number;
    newUsd: number;
  }[];
  viewers: { email: string }[];
  organizations: {
    id: string;
    name: string;
    status: string;
    endsAt: string | null;
    owners: string[];
    latestPayment: Payment | null;
  }[];
};
export function DaislyBillingAdmin() {
  const fetch = useFetch();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, mutate, error } = useSWR<AdminData>(
    `/daisly-billing/admin?page=${page}&search=${encodeURIComponent(query)}`,
    async (path: string) => {
      const response = await fetch(path);
      if (!response.ok)
        throw new Error(
          'Billing administration is unavailable for this account.'
        );
      return response.json();
    }
  );
  const [kes, setKes] = useState('');
  const [usd, setUsd] = useState('');
  useEffect(() => {
    if (data?.prices) {
      setKes(String(data.prices.kesAmount / 100));
      setUsd(String(data.prices.usdAmount / 100));
    }
  }, [data?.prices.kesAmount, data?.prices.usdAmount]);
  async function savePrices() {
    setBusy(true);
    try {
      const response = await fetch('/daisly-billing/admin/prices', {
        method: 'POST',
        body: JSON.stringify({
          kesAmount: Math.round(Number(kes) * 100),
          usdAmount: Math.round(Number(usd) * 100),
        }),
      });
      if (!response.ok) throw new Error('Unable to update prices.');
      await mutate();
      setMessage('Regional prices saved. New checkouts use these prices.');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function access(target: string, granted: boolean) {
    setBusy(true);
    try {
      const response = await fetch('/daisly-billing/admin/access', {
        method: 'POST',
        body: JSON.stringify({ email: target, granted }),
      });
      if (!response.ok)
        throw new Error(
          'Unable to update access. Confirm the email identifies a single active account.'
        );
      setMessage(
        granted
          ? 'Billing viewer access granted.'
          : 'Billing viewer access revoked.'
      );
      setEmail('');
      await mutate();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (error)
    return (
      <section className={styles.surface}>
        <div className={styles.loading} role="alert">
          {error.message}
        </div>
      </section>
    );
  if (!data)
    return (
      <section className={styles.surface}>
        <div className={styles.loading} role="status">
          Loading billing administration…
        </div>
      </section>
    );
  const paymentGroups = [
    'paid',
    'pending',
    ...new Set(
      data.paymentTotals
        .filter((total) => !['paid', 'pending'].includes(total.status))
        .map((total) => total.status)
    ),
  ];
  const metricNames: Record<string, string> = {
    paid: 'Collected payments',
    pending: 'Awaiting payment',
    failed: 'Failed payments',
    refunded: 'Refunded payments',
  };
  return (
    <section className={styles.surface}>
      <div className={styles.content}>
        <header className={styles.pageHeading}>
          <div>
            <h1>Billing administration</h1>
            <p>Monitor workspace subscriptions, payments and pricing.</p>
          </div>
          <span
            className={styles.status}
            data-tone={data.mode === 'test' ? 'amber' : 'green'}
          >
            <span className={styles.statusDot} />
            {data.mode === 'test' ? 'Test payment mode' : 'Live payment mode'}
          </span>
        </header>
        <div className={styles.metrics}>
          <article className={styles.metric}>
            <div className={styles.metricLabel}>
              <IconBox name="workspace" />
              {query ? 'Matching workspaces' : 'Total workspaces'}
            </div>
            <div className={styles.metricValue}>
              {data.total.toLocaleString()}
            </div>
            <small>{query ? `Search: ${query}` : 'Across the platform'}</small>
          </article>
          {paymentGroups.map((status) => {
            const totals = data.paymentTotals.filter(
              (total) => total.status === status
            );
            const count = totals.reduce((sum, total) => sum + total.count, 0);
            return (
              <article className={styles.metric} key={status}>
                <div className={styles.metricLabel}>
                  <IconBox name={status === 'paid' ? 'receipt' : 'clock'} />
                  {metricNames[status] || `${status} payments`}
                </div>
                {totals.length ? (
                  totals.map((total) => (
                    <div key={total.currency} className={styles.metricValue}>
                      {money(total.amount, total.currency)}
                    </div>
                  ))
                ) : (
                  <div className={styles.metricValue}>—</div>
                )}
                <small>
                  {count} {count === 1 ? 'transaction' : 'transactions'} ·{' '}
                  {data.mode === 'test' ? 'Sandbox' : 'Live'}
                </small>
              </article>
            );
          })}
        </div>
        {message && (
          <div className={styles.feedback} role="status">
            {message}
          </div>
        )}
        <div className={styles.adminGrid}>
          <div className={styles.stack}>
            <section className={`${styles.card} ${styles.tableCard}`}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>Workspace subscriptions</h2>
                  <p>Review access status and recent payments.</p>
                </div>
                <form
                  className={styles.searchForm}
                  onSubmit={(event) => {
                    event.preventDefault();
                    setPage(0);
                    setQuery(search);
                  }}
                >
                  <div className={styles.searchInput}>
                    <Icon name="search" />
                    <input
                      type="search"
                      aria-label="Search workspaces"
                      placeholder="Workspace or email"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>
                  <button className={styles.secondary}>Search</button>
                  {query && (
                    <button
                      className={styles.textButton}
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setQuery('');
                        setPage(0);
                      }}
                    >
                      Clear
                    </button>
                  )}
                </form>
              </div>
              {data.organizations.length ? (
                <div className={styles.tableScroll}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        {[
                          'Workspace / owner',
                          'Subscription',
                          'Access through',
                          'Latest payment',
                        ].map((label) => (
                          <th scope="col" key={label}>
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.organizations.map((org) => (
                        <tr key={org.id}>
                          <td>
                            <div className={styles.workspace}>
                              <span
                                className={styles.avatar}
                                aria-hidden="true"
                              >
                                {org.name
                                  .trim()
                                  .split(/\s+/)
                                  .slice(0, 2)
                                  .map((word) => word[0])
                                  .join('')
                                  .toUpperCase() || 'D'}
                              </span>
                              <div className={styles.workspaceText}>
                                <strong>{org.name}</strong>
                                <small>
                                  {org.owners.join(', ') || 'No owner recorded'}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <Status status={org.status} />
                          </td>
                          <td>{date(org.endsAt)}</td>
                          <td>
                            {org.latestPayment ? (
                              <>
                                <strong className={styles.amount}>
                                  {money(
                                    org.latestPayment.amount,
                                    org.latestPayment.currency
                                  )}
                                </strong>
                                <small>
                                  {org.latestPayment.status
                                    .charAt(0)
                                    .toUpperCase() +
                                    org.latestPayment.status.slice(1)}
                                </small>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty
                  icon="workspace"
                  title="No workspaces found"
                  description="Try searching for a different workspace or owner email."
                />
              )}
              <footer className={styles.tableFooter}>
                <span>
                  {data.total
                    ? `Showing ${page * 50 + 1}–${Math.min(
                        data.total,
                        page * 50 + 50
                      )} of ${data.total}`
                    : '0 workspaces'}
                </span>
                <div className={styles.inline}>
                  <button
                    className={styles.iconButton}
                    disabled={!page}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className={styles.iconButton}
                    disabled={(page + 1) * 50 >= data.total}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              </footer>
            </section>
            {data.canGrant && data.audit.length > 0 && (
              <section className={styles.card}>
                <header className={styles.cardHeading}>
                  <div>
                    <h2>Access activity</h2>
                    <p>Recent grants and revocations of billing access.</p>
                  </div>
                  <IconBox name="shield" />
                </header>
                <div className={styles.historyList}>
                  {data.audit.map((event) => (
                    <div key={event.id}>
                      <strong>
                        {event.granted ? 'Access granted' : 'Access revoked'}
                      </strong>{' '}
                      · {event.target}
                      <small>
                        {event.actor} · {date(event.createdAt)}
                      </small>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
          <aside className={`${styles.stack} ${styles.adminSidebar}`}>
            <section className={styles.card}>
              <header className={styles.cardHeading}>
                <div>
                  <h2>Regional prices</h2>
                  <p>Configure the 30-day plan.</p>
                </div>
                <IconBox name="card" />
              </header>
              {data.canGrant ? (
                <form
                  className={styles.form}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void savePrices();
                  }}
                >
                  <div className={styles.field}>
                    <label className={styles.fieldLabel} htmlFor="daisly-kes">
                      Kenya <small>Active currency</small>
                    </label>
                    <div className={styles.priceField}>
                      <span>KES</span>
                      <input
                        id="daisly-kes"
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        value={kes}
                        onChange={(event) => setKes(event.target.value)}
                      />
                    </div>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.fieldLabel} htmlFor="daisly-usd">
                      Global{' '}
                      <small>
                        {data.usdCheckoutEnabled
                          ? 'Active currency'
                          : 'Reserved for future activation'}
                      </small>
                    </label>
                    <div className={styles.priceField}>
                      <span>USD</span>
                      <input
                        id="daisly-usd"
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        value={usd}
                        onChange={(event) => setUsd(event.target.value)}
                      />
                    </div>
                  </div>
                  <button disabled={busy} className={styles.primary}>
                    {busy ? 'Please wait…' : 'Save prices'}
                    <Icon name="check" />
                  </button>
                </form>
              ) : (
                <ul className={styles.benefits}>
                  <li>{money(data.prices.kesAmount, 'KES')} / 30 days</li>
                  <li>{money(data.prices.usdAmount, 'USD')} / 30 days</li>
                </ul>
              )}
              <div className={styles.sectionDivider}>
                <p className={styles.fine}>
                  New checkouts use the saved prices. Existing payments retain
                  their original amount.
                </p>
              </div>
              {!data.usdCheckoutEnabled && (
                <div className={styles.sectionDivider}>
                  <Notice warning>
                    USD checkout is awaiting merchant activation. Customers
                    currently pay in KES.
                  </Notice>
                </div>
              )}
              {data.canGrant && data.priceAudit.length > 0 && (
                <details
                  className={`${styles.sectionDivider} ${styles.history}`}
                >
                  <summary>Recent price changes</summary>
                  <div className={styles.historyList}>
                    {data.priceAudit.slice(0, 5).map((change) => (
                      <div key={change.id}>
                        KES {money(change.oldKes, 'KES')} →{' '}
                        {money(change.newKes, 'KES')}
                        <br />
                        USD {money(change.oldUsd, 'USD')} →{' '}
                        {money(change.newUsd, 'USD')}
                        <small>{date(change.createdAt)}</small>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </section>
            {data.canGrant && (
              <section className={styles.card}>
                <header className={styles.cardHeading}>
                  <div>
                    <h2>Billing viewer access</h2>
                    <p>Grant read-only access to billing across workspaces.</p>
                  </div>
                  <IconBox name="users" />
                </header>
                <form
                  className={styles.form}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void access(email, true);
                  }}
                >
                  <div className={styles.field}>
                    <label htmlFor="daisly-viewer">Account email</label>
                    <input
                      id="daisly-viewer"
                      type="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="name@example.com"
                    />
                  </div>
                  <button disabled={busy} className={styles.secondary}>
                    <Icon name="users" />
                    Grant viewer access
                  </button>
                </form>
                <div className={styles.sectionDivider}>
                  {data.viewers.length ? (
                    data.viewers.map((viewer) => (
                      <div className={styles.accessRow} key={viewer.email}>
                        <span>{viewer.email}</span>
                        <button
                          disabled={busy}
                          className={`${styles.textButton} ${styles.danger}`}
                          onClick={() => access(viewer.email, false)}
                        >
                          Revoke
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className={styles.fine}>No delegated viewers.</p>
                  )}
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
