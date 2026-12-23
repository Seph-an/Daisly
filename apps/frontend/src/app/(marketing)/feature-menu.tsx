'use client';

import { useEffect, useRef, useState } from 'react';
import s from './site.module.css';

export function FeatureMenu({
  links,
}: {
  links: { name: string; slug: string; icon: string; preview?: boolean }[];
}) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div ref={wrapper}>
      <button
        ref={trigger}
        type="button"
        className={s.trigger}
        aria-expanded={open}
        aria-controls="feature-links"
        onClick={() => setOpen(!open)}
      >
        Features
        <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
          <path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>
      <div
        id="feature-links"
        className={s.dropdown}
        hidden={!open}
        onClick={() => setOpen(false)}
      >
        {links.map(({ name, icon, preview, slug }) => (
          <a key={slug} href={'/features/' + slug}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d={icon} />
            </svg>
            {name}
            {preview && <small>Concept</small>}
          </a>
        ))}
        <a href="/#features">Explore all features →</a>
      </div>
    </div>
  );
}
