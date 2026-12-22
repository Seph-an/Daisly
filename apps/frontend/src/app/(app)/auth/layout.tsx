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
          <div className={styles.brand}>
            <LogoTextComponent />
          </div>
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
            {[
              'instagram',
              'linkedin',
              'youtube',
              'tiktok',
              'facebook',
              'pinterest',
            ].map((platform) => (
              <span key={platform}>
                <Image
                  src={`/icons/platforms/${platform}.png`}
                  width={48}
                  height={48}
                  alt=""
                  unoptimized
                />
              </span>
            ))}
          </div>
          <p>
            {t('daisely_socials', 'All your socials,')}
            <br />
            <strong>{t('daisely_calendar', 'one calendar.')}</strong>
          </p>
        </aside>
      </main>
    </MantineWrapper>
  );
}
