import { getT } from '@gitroom/react/translation/get.translation.service.backend';

export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import Image from 'next/image';
import styles from '@gitroom/frontend/components/auth/auth.module.css';
import { AttributionComponent } from '@gitroom/frontend/components/auth/attribution.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
const ReturnUrlComponent = loadDynamic(() => import('./return.url.component'));
const platforms = [
  'instagram',
  'linkedin',
  'youtube',
  'tiktok',
  'facebook',
  'pinterest',
  'whatsapp',
];

export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const t = await getT();

  return (
    <MantineWrapper>
      <Toaster />
      <ReturnUrlComponent />
      <AttributionComponent />
      <main className={styles.page}>
        <section className={styles.content}>
          <a className={styles.brand} href="/" aria-label="DaislyPost home">
            <LogoTextComponent />
          </a>
          <div className={styles.formArea}>{children}</div>
        </section>
        <aside className={styles.poster}>
          <div className={styles.orbit} aria-hidden="true">
            <Image
              src="/digital-daisy.png"
              width={200}
              height={200}
              alt=""
              unoptimized
            />
            <div className={styles.ring}>
              {platforms.map((platform, index) => {
                const angle = (2 * Math.PI * index) / platforms.length;
                return (
                  <span
                    key={platform}
                    style={{
                      left: `${50 + 50 * Math.sin(angle)}%`,
                      top: `${50 - 50 * Math.cos(angle)}%`,
                    }}
                  >
                    <Image
                      src={`/icons/platforms/${platform}.png`}
                      width={48}
                      height={48}
                      alt=""
                      unoptimized
                    />
                  </span>
                );
              })}
            </div>
          </div>
          <p>
            {t('daisly_socials', 'All your socials,')}
            <br />
            <strong>{t('daisly_calendar', 'one calendar.')}</strong>
          </p>
        </aside>
      </main>
    </MantineWrapper>
  );
}
