import Image from 'next/image';
import type { ReactNode } from 'react';
import { jakartaSans } from '../../fonts/plus-jakarta-sans/plus.jakarta.sans.font';
import s from './site.module.css';

export const dynamic = 'force-dynamic';

function Brand() {
  return (
    <a className={s.brand} href="/" aria-label="DaislyPost home">
      <Image src="/digital-daisy.png" alt="" width={38} height={38} unoptimized />
      DaislyPost
    </a>
  );
}

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={s.document}>
      <body className={jakartaSans.className}>
        <a className={s.skip} href="#main">Skip to content</a>
        <header className={s.header}>
          <nav className={s.nav} aria-label="Main">
            <Brand />
            <div className={s.links}>
              <a href="/#features">Features</a>
              <a href="/#workflow">How it works</a>
              <a href="/pricing">Pricing</a>
              <a href="/#faq">FAQ</a>
            </div>
            <div className={s.actions}>
              <a href="/auth/login">Sign In</a>
              <a href="/auth" className={s.button}>Free Trial</a>
            </div>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className={s.footer}>
          <Brand />
          <span>© {new Date().getFullYear()} DaislyPost</span>
          <a href="/#features">Features</a>
          <a href="/pricing">Pricing</a>
          <a href="/auth/login">Sign In</a>
        </footer>
      </body>
    </html>
  );
}
