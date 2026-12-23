import { notFound } from 'next/navigation';
import { featureSlugs } from '../../../../feature-routes';
import { guides } from '../../catalog';
import { Demo } from '../../demo';
import { marketingMetadata, TrialNote } from '../../shared';
import s from '../../site.module.css';

type Props = { params: Promise<{ slug: string }> };

async function feature({ params }: Props) {
  const { slug } = await params;
  return featureSlugs.find((item) => item === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const slug = await feature(props);
  const item = guides[slug];
  return marketingMetadata(
    '/features/' + slug,
    item.name + (item.preview ? ' concept' : ''),
    item.summary,
  );
}

export default async function FeaturePage(props: Props) {
  const slug = await feature(props);
  const item = guides[slug];
  const next = featureSlugs[(featureSlugs.indexOf(slug) + 1) % featureSlugs.length];
  return (
    <>
      <section className={s.hero}>
        <div className={s.detail}>
          <p className={s.label}>
            {item.name}
            {item.preview && ' · Concept'}
          </p>
          <h1>{item.title}</h1>
          <p className={s.intro}>{item.summary}</p>
          <div className={s.ctas}>
            <a className={s.button} href="#demo">
              Try the demo ↓
            </a>
            <a className={s.secondary} href="/pricing">
              Compare plans
            </a>
          </div>
          <p className={s.note}>
            {item.preview
              ? 'Preview only. This service is unavailable for purchase.'
              : slug === 'teamwork' || slug === 'rss-drafts'
                ? 'Included with Team, Pro and Ultimate.'
                : 'Available on all paid plans. Channel support and usage limits vary.'}
          </p>
        </div>
        <Demo slug={slug} />
      </section>
      <section className={s.workflow}>
        <div>
          <p className={s.label}>
            {item.preview ? 'Proposed workflow' : 'A practical example'}
          </p>
          <h2>{item.name} in three steps</h2>
          <p>{item.tip}</p>
          <a className={s.secondary} href="/how-it-works">
            See how to get started →
          </a>
        </div>
        <ol>
          {item.steps.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </section>
      <section className={s.section}>
        <h2>Explore {guides[next].name.toLowerCase()}</h2>
        <div className={s.ctas}>
          <a className={s.secondary} href={'/features/' + next}>
            Next demo →
          </a>
          {!item.preview && (
            <a className={s.button} href="/auth">
              Free Trial →
            </a>
          )}
        </div>
        {!item.preview && <TrialNote />}
      </section>
    </>
  );
}
