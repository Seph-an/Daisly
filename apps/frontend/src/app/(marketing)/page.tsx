import Image from 'next/image';
import { Campaign } from './campaign';
import { marketingMetadata, Questions, TrialNote } from './shared';
import s from './site.module.css';

export function generateMetadata() {
  return marketingMetadata('/');
}

const networks = ['Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'YouTube', 'Pinterest', 'Threads', 'Bluesky'];
const features = [
  ['Calendar', 'See the gaps in your week', 'Move between day, week, month and list views. Filter by channel to spot an empty Friday or three posts competing for the same hour.', 'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16M8 15h3m2 0h3'],
  ['Publishing', 'Write once, tailor each post', 'Start with one idea. Give Instagram a shorter caption, add context on LinkedIn and choose the media that fits each audience.', 'M3 11 21 3l-7 18-3-8-8-2Zm8 2L21 3'],
  ['Scheduling', 'Change plans in seconds', 'A launch moved to next week? Drag scheduled posts to a new slot and check the rest of the campaign before it goes live.', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2'],
  ['Media library', 'Reuse the work you already did', 'Keep photos and clips alongside your drafts. Bring a product shot back for a reminder post without digging through old messages.', 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1'],
  ['Team access', 'Give everyone the same plan', 'On team plans, invite collaborators into the workspace. Check drafts, scheduled posts and published work together before your next handoff.', 'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 20v-1a7 5 0 0 1 14 0v1M19 6v6m-3-3h6'],
  ['Analytics', 'Find the ideas worth repeating', 'Review performance on supported networks. Compare the response to a tutorial and a product announcement before deciding what to publish next.', 'M4 4v16h17M8 15v-4m5 4V6m5 9V9'],
];

export default function Home() {
  return (
    <>
      <section className={s.hero}>
        <div>
          <p className={s.label}>Social media scheduling</p>
          <h1>Plan your week.<br /><em>Post your way.</em></h1>
          <p className={s.intro}>Turn one idea into posts for every channel. Write, schedule and track them in one shared calendar.</p>
          <div className={s.ctas}>
            <a className={s.button} href="/auth">Free Trial <span aria-hidden="true">→</span></a>
            <a className={s.secondary} href="/pricing">Compare plans</a>
          </div>
          <TrialNote />
        </div>
        <Campaign />
      </section>
      <section aria-label="Supported social networks" className={s.networks}>
        {networks.map(name => (
          <span key={name}>
            <Image src={'/icons/platforms/' + name.toLowerCase() + '.png'} width={25} height={25} alt="" unoptimized />
            {name}
          </span>
        ))}
      </section>
      <section className={s.section} id="features">
        <p className={s.label}>Features</p>
        <h2>From first draft to next week’s plan</h2>
        <div className={s.features}>
          {features.map(([label, title, copy, path]) => (
            <article key={label}>
              <div className={s.icon}>
                <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                  <path d={path} />
                </svg>
                {label}
              </div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <section className={s.workflow} id="workflow">
        <div>
          <p className={s.label}>How it works</p>
          <h2>Try a three-post launch</h2>
          <p>Have a new product coming out on Friday? Build the week around one audience question.</p>
          <a className={s.secondary} href="#demo">Explore the sample calendar ↑</a>
        </div>
        <ol>
          <li><b>Monday · Ask</b>Connect your channels and draft a question about the problem your product solves. Save the replies as ideas for Friday.</li>
          <li><b>Wednesday · Show</b>Schedule a short clip answering the most common question. Adapt the caption for each network and preview the post.</li>
          <li><b>Friday · Invite</b>Publish the launch details with one clear next step. Review which posts earned responses and use them to plan next week.</li>
        </ol>
      </section>
      <Questions items={[
        ['Can I schedule different versions of the same post?', 'Yes. Select your channels, then adjust the copy and media for each one. Network limits and supported formats can differ.'],
        ['Can I move a post after scheduling it?', 'Yes. Drag a scheduled post to a future time in the calendar, or open the post to edit its publishing date.'],
        ['What counts as a channel?', 'Each connected account or page counts separately. An Instagram account and two Facebook pages use three channels.'],
        ['Can my team work in the same calendar?', 'Team, Pro and Ultimate include team access. Standard is designed for someone managing their own publishing schedule.'],
        ['Will every post publish automatically?', 'Publishing depends on the network, account permissions and post format. Some formats require a final step in the social app.'],
      ]} />
      <section className={s.close}>
        <h2>How many channels do you manage?</h2>
        <a className={s.button} href="/pricing">Find your plan →</a>
      </section>
    </>
  );
}
