'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
const button =
  'rounded-lg bg-btnPrimary px-4 py-2 font-semibold text-white disabled:opacity-50';

export function DaislyBillingBanner() {
  const user = useUser();
  const fetch = useFetch();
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
    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-newBgColorInner border-b border-newBgLineColor">
      <span className="font-semibold truncate max-w-full">
        {user?.organizationName}
      </span>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {user?.orgId && (
          <Link
            href="/billing"
            className={`rounded-full px-3 py-1 font-semibold ${
              data?.status === 'expired'
                ? 'bg-red-500/15 text-red-500'
                : 'bg-green-500/15 text-green-500'
            }`}
          >
            {data
              ? `${labels[data.status] || data.status}${
                  data.endsAt ? ` · ${date(data.endsAt)}` : ''
                }`
              : 'Subscription'}
          </Link>
        )}
        {(user?.isSuperAdmin || user?.billingViewer) && !user?.impersonate && (
          <Link href="/billing/admin" className="underline">
            Billing administration
          </Link>
        )}
      </div>
    </div>
  );
}

export function DaislyBilling() {
  const fetch = useFetch();
  const user = useUser();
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
    if (reference) void verify();
  }, [reference]);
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
  if (error) return <p role="alert">Billing is temporarily unavailable.</p>;
  if (!data) return <p>Loading subscription…</p>;
  const canPay = user?.role === 'SUPERADMIN' || user?.role === 'ADMIN';
  return (
    <section className="w-full max-w-4xl mx-auto space-y-6 p-4">
      <header>
        <h1 className="text-3xl font-semibold">Subscription</h1>
        <p className="text-textItemBlur mt-1">
          Manage your Daisly plan and payment history for {data.name}.
        </p>
      </header>
      <div className="rounded-2xl border border-newBgLineColor p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Daisly monthly</h2>
          <span className="rounded-full bg-boxFocused px-3 py-1">
            {labels[data.status] || data.status}
          </span>
        </div>
        <div className="text-3xl font-semibold">
          {money(data.amount, data.currency)}{' '}
          <span className="text-base font-normal text-textItemBlur">
            / 30 days
          </span>
        </div>
        {data.enabled ? (
          <p>
            {data.status === 'trial' ? 'Free trial ends' : 'Access ends'}{' '}
            {date(data.endsAt)}.
          </p>
        ) : (
          <p>
            Free access during the billing rollout. Paid checkout will be
            available when billing launches.
          </p>
        )}
        {data.status === 'trial' && (
          <p className="text-textItemBlur">
            Your trial includes three social channels and up to 30 scheduled
            posts. No payment details are required until you subscribe.
          </p>
        )}
        <p className="text-textItemBlur">
          10 social channels, scheduling, team collaboration and analytics.
          Renew securely with Paystack whenever you need another 30 days. Early
          renewals extend your existing access.
        </p>
        {data.enabled && data.mode === 'test' && (
          <p className="text-amber-500">Test payment mode</p>
        )}
        {canPay && (
          <button
            className={button}
            disabled={busy || !data.checkoutAvailable}
            onClick={checkout}
          >
            {busy
              ? 'Please wait…'
              : data.status === 'active'
              ? 'Extend subscription'
              : 'Subscribe with Paystack'}
          </button>
        )}
        {!canPay && <p>Ask a workspace administrator to manage payments.</p>}
        {!data.checkoutAvailable && <p>Checkout is currently unavailable.</p>}
        {reference && (
          <button
            disabled={busy}
            onClick={() => verify()}
            className="underline"
          >
            Verify payment again
          </button>
        )}
        {message && <p role="status">{message}</p>}
      </div>
      <h2 className="text-xl font-semibold">Payment history</h2>
      {data.payments.length === 0 ? (
        <p className="text-textItemBlur">No payments yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead>
              <tr>
                {[
                  'Date',
                  'Reference',
                  'Amount',
                  'Status',
                  'Access through',
                ].map((label) => (
                  <th key={label} className="text-start p-3">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.payments.map((payment) => (
                <tr
                  key={payment.reference}
                  className="border-t border-newBgLineColor"
                >
                  <td className="p-3">
                    {date(payment.paidAt || payment.createdAt)}
                  </td>
                  <td className="p-3">{payment.reference}</td>
                  <td className="p-3">
                    {money(payment.amount, payment.currency)}
                  </td>
                  <td className="p-3 capitalize">
                    {payment.status}
                    {payment.refundAmount && payment.status !== 'refunded'
                      ? ` · Refunded ${money(
                          payment.refundAmount,
                          payment.currency
                        )}`
                      : ''}
                  </td>
                  <td className="p-3">
                    {date(payment.paidThrough)}
                    {payment.status === 'pending' && (
                      <button
                        className="ml-2 underline"
                        disabled={busy}
                        onClick={() => verify(payment.reference)}
                      >
                        Check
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
  if (error) return <p role="alert">{error.message}</p>;
  if (!data) return <p>Loading billing administration…</p>;
  return (
    <section className="w-full p-5 space-y-5 overflow-auto">
      <h1 className="text-3xl font-semibold">Billing administration</h1>
      <p>
        {data.total} workspaces ·{' '}
        {data.mode === 'test' ? 'Test payment mode' : 'Live payment mode'}
      </p>
      <section className="rounded-xl border border-newBgLineColor p-5 space-y-3">
        <h2 className="text-xl font-semibold">Regional prices</h2>
        {data.canGrant ? (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void savePrices();
            }}
          >
            <label className="flex flex-col gap-1">
              Kenya (KES)
              <input
                className="bg-newBgColorInner border border-newBgLineColor rounded-lg px-3 py-2"
                type="number"
                min="1"
                step="0.01"
                required
                value={kes}
                onChange={(event) => setKes(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1">
              Global (USD)
              <input
                className="bg-newBgColorInner border border-newBgLineColor rounded-lg px-3 py-2"
                type="number"
                min="1"
                step="0.01"
                required
                value={usd}
                onChange={(event) => setUsd(event.target.value)}
              />
            </label>
            <button disabled={busy} className={button}>
              Save prices
            </button>
          </form>
        ) : (
          <p>
            {money(data.prices.kesAmount, 'KES')} ·{' '}
            {money(data.prices.usdAmount, 'USD')} / 30 days
          </p>
        )}
        <p className="text-sm text-textItemBlur">
          Prices apply to new checkouts. Existing payment records keep their
          original amount.
        </p>
        {!data.usdCheckoutEnabled && (
          <p className="text-sm text-amber-500">
            USD checkout requires USD to be enabled on your Paystack merchant
            account.
          </p>
        )}
        {data.canGrant &&
          data.priceAudit.slice(0, 5).map((change) => (
            <p className="text-sm" key={change.id}>
              {date(change.createdAt)} · Kenya {money(change.oldKes, 'KES')} →{' '}
              {money(change.newKes, 'KES')} · Global{' '}
              {money(change.oldUsd, 'USD')} → {money(change.newUsd, 'USD')}
            </p>
          ))}
      </section>
      <div className="flex flex-wrap gap-3">
        {data.paymentTotals.map((total) => (
          <div
            key={`${total.currency}-${total.status}`}
            className="rounded-xl border border-newBgLineColor p-4"
          >
            <div className="capitalize text-textItemBlur">
              {total.status} payments · {total.count}
            </div>
            <div className="text-xl font-semibold">
              {money(total.amount, total.currency)}
            </div>
          </div>
        ))}
      </div>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(0);
          setQuery(search);
        }}
      >
        <input
          className="bg-newBgColorInner border border-newBgLineColor rounded-lg px-3 py-2"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Workspace or email"
          aria-label="Search workspaces"
        />
        <button className={button}>Search</button>
      </form>
      <div className="overflow-x-auto rounded-xl border border-newBgLineColor">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {[
                'Workspace',
                'Owners',
                'Subscription',
                'Access through',
                'Latest payment',
              ].map((label) => (
                <th className="text-start p-3" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.organizations.map((org) => (
              <tr key={org.id} className="border-t border-newBgLineColor">
                <td className="p-3 font-semibold">{org.name}</td>
                <td className="p-3">{org.owners.join(', ')}</td>
                <td className="p-3">{labels[org.status] || org.status}</td>
                <td className="p-3">{date(org.endsAt)}</td>
                <td className="p-3">
                  {org.latestPayment
                    ? `${money(
                        org.latestPayment.amount,
                        org.latestPayment.currency
                      )} · ${org.latestPayment.status}`
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-4 items-center">
        <button disabled={!page} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>Page {page + 1}</span>
        <button
          disabled={(page + 1) * 50 >= data.total}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
      {data.canGrant && (
        <div className="rounded-xl border border-newBgLineColor p-5 space-y-4">
          <h2 className="font-semibold text-xl">Billing viewer access</h2>
          <p>
            Grant an existing account permission to view billing across
            workspaces.
          </p>
          <form
            className="flex flex-wrap gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void access(email, true);
            }}
          >
            <input
              className="bg-newBgColorInner border border-newBgLineColor rounded-lg px-3 py-2"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Account email"
              aria-label="Account email"
            />
            <button disabled={busy} className={button}>
              Grant viewer access
            </button>
          </form>
          {data.viewers.map((viewer) => (
            <div
              key={viewer.email}
              className="flex items-center justify-between gap-2"
            >
              <span>{viewer.email}</span>
              <button
                disabled={busy}
                className="underline"
                onClick={() => access(viewer.email, false)}
              >
                Revoke
              </button>
            </div>
          ))}
        </div>
      )}
      {data.canGrant && data.audit.length > 0 && (
        <div className="rounded-xl border border-newBgLineColor p-5 space-y-3">
          <h2 className="text-xl font-semibold">Recent access changes</h2>
          {data.audit.map((event) => (
            <div key={event.id} className="text-sm">
              {date(event.createdAt)} · {event.actor}{' '}
              {event.granted ? 'granted' : 'revoked'} access for {event.target}
            </div>
          ))}
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
