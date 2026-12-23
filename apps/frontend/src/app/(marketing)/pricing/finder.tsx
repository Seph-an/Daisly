'use client';

import { useState } from 'react';
import s from '../site.module.css';

type Plan = { name: string; channels: number; shared: boolean; feeds: boolean };

export function Finder({ plans }: { plans: Plan[] }) {
  const [count, setCount] = useState('3');
  const [shared, setShared] = useState(false);
  const [feeds, setFeeds] = useState(false);
  const channels = Number(count);
  const match = plans.find(plan =>
    plan.channels >= channels && (!shared || plan.shared) && (!feeds || plan.feeds)
  );

  return (
    <div className={s.finder}>
      <label>
        Channels
        <input type="number" inputMode="numeric" min="1" step="1" value={count}
          onChange={event => setCount(event.target.value)} />
      </label>
      <label>
        <input type="checkbox" checked={shared}
          onChange={event => setShared(event.target.checked)} />
        Team access
      </label>
      <label>
        <input type="checkbox" checked={feeds} onChange={event => setFeeds(event.target.checked)} />
        RSS drafts
      </label>
      <div aria-live="polite">
        {!Number.isInteger(channels) || channels < 1 ? 'Enter a positive whole number.'
          : match ? <a href={'#' + match.name}>View {match.name} · up to {match.channels} channels ↓</a>
          : 'This exceeds the largest listed plan.'}
      </div>
    </div>
  );
}
