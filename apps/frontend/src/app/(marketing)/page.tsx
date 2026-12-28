import { featuredNetworks } from '../../featured-channels';
import { featureSlugs } from '../../feature-routes';
import { guides } from './catalog';
import { Tour } from './tour';
import Image from 'next/image';
import { Campaign } from './campaign';
import { marketingMetadata, Questions, TrialNote } from './shared';
import s from './site.module.css';

export function generateMetadata() {
  return marketingMetadata('/');
}

export default function Home() {
  return (
    <>
      <section className={s.hero}>
        <div>
          <p className={s.label}>Social media scheduling</p>
          <h1>
            Struggling to keep up with
            <br />
            <em>social media?</em>
          </h1>
          <p className={s.intro}>
            Schedule weeks’ worth of posts in one sitting. DaislyPost publishes them while you run your business.
          </p>
          <div className={s.ctas}>
            <a className={s.button} href="/auth">
              Free Trial <span aria-hidden="true">→</span>
            </a>
            <a className={s.secondary} href="/pricing">
              Compare plans
            </a>
          </div>
          <TrialNote />
        </div>
        <Campaign />
      </section>
      <section aria-label="Supported social networks" className={s.networks}>
        {featuredNetworks.map(({ identifier, name }) => (
          <span key={identifier}>
            <Image
              src={
                identifier === 'youtube'
                  ? '/icons/platforms/youtube.svg'
                  : `/icons/platforms/${identifier}.png`
              }
              width={identifier === 'youtube' ? 30 : 25}
              height={identifier === 'youtube' ? 21 : 25}
              alt=""
              unoptimized
            />
            {name}
          </span>
        ))}
      </section>
      <section className={s.section} id="features">
        <p className={s.label}>Features</p>
        <h2>From first draft to next week’s plan</h2>
        <div className={s.features}>
          {featureSlugs.map((slug) => {
            const { name, title, summary, icon, preview } = guides[slug];
            return (
              <article key={slug}>
                <div className={s.icon}>
                  <svg
                    width="23"
                    height="23"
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
                </div>
                <h3>{title}</h3>
                <p>{summary}</p>
                <a href={'/features/' + slug} aria-label={'Explore ' + name}>
                  {preview ? 'Preview concept' : 'Try the demo'} →
                </a>
              </article>
            );
          })}
        </div>
      </section>
      <section className={s.overview}>
        <p className={s.label}>How it works</p>
        <h2>Watch a post go from draft to published</h2>
        <Tour />
        <a className={s.secondary} href="/how-it-works">
          Open the getting started guide →
        </a>
      </section>
      <section className={s.workflow} id="workflow">
        <div>
          <p className={s.label}>How it works</p>
          <h2>Try a three-post launch</h2>
          <p>
            Have a new product coming out on Friday? Build the week around one audience
            question.
          </p>
          <a className={s.secondary} href="#demo">
            Explore the sample calendar ↑
          </a>
        </div>
        <ol>
          <li>
            <b>Monday · Ask</b>Connect your channels and draft a question about the problem
            your product solves. Save the replies as ideas for Friday.
          </li>
          <li>
            <b>Wednesday · Show</b>Schedule a short clip answering the most common question.
            Adapt the caption for each network and preview the post.
          </li>
          <li>
            <b>Friday · Invite</b>Publish the launch details with one clear next step. Review
            which posts earned responses and use them to plan next week.
          </li>
        </ol>
      </section>
      <Questions
        items={[
          [
            'Can I schedule different versions of the same post?',
            'Yes. Select your channels, then adjust the copy and media for each one. Network limits and supported formats can differ.',
          ],
          [
            'Can I move a post after scheduling it?',
            'Yes. Drag a scheduled post to a future time in the calendar, or open the post to edit its publishing date.',
          ],
          [
            'What counts as a channel?',
            'Each connected account or page counts separately. An Instagram account and two LinkedIn pages use three channels.',
          ],
          [
            'Can my team work in the same calendar?',
            'Team, Pro and Ultimate include team access. Standard is designed for someone managing their own publishing schedule.',
          ],
          [
            'How does AI writing work?',
            'Start with a brief, then ask for a caption or a variation. Review names, dates, links and claims before sharing. The interactive example uses templates and does not send your text to a model.',
          ],
          [
            'Can DaislyPost post for me while I’m offline?',
            'Scheduled posts are processed by the service, so you can close your browser. The channel must stay connected and some formats need a final action on your phone.',
          ],
          [
            'Can I schedule posts through WhatsApp today?',
            'WhatsApp is a concept preview. You can try scheduling, immediate publishing and analytics requests in a simulated chat. No live number is connected.',
          ],
          [
            'Can I hire someone to manage my accounts?',
            'Managed social is a proposed service with a sample briefing tool. Personal account management is not included in any current subscription.',
          ],
          [
            'Which performance figures can I see?',
            'The available metrics depend on the network and account permissions. Compare similar posts within the same network and time period.',
          ],
          [
            'How can I avoid automated replies to unrelated comments?',
            'Use a distinctive keyword tied to the post, such as “itinerary”. Test likely questions and leave sensitive or unusual requests for a person.',
          ],
          [
            'Will every post publish automatically?',
            'Publishing depends on the network, account permissions and post format. Some formats require a final step in the social app.',
          ],
        ]}
      />
      <section className={s.close}>
        <h2>How many channels do you manage?</h2>
        <a className={s.button} href="/pricing">
          Find your plan →
        </a>
      </section>
    </>
  );
}
