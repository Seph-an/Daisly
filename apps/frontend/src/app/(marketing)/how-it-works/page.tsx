import { Tour } from '../tour';
import { marketingMetadata, Questions, TrialNote } from '../shared';
import s from '../site.module.css';

export function generateMetadata() {
  return marketingMetadata(
    '/how-it-works',
    'How DaislyPost works',
    'Take a guided tour from connecting your social channels to scheduling your first post and reading performance reports.',
  );
}

export default function HowItWorks() {
  return (
    <>
      <section className={s.pricing}>
        <p className={s.label}>How it works</p>
        <h1>
          Your first post in <em>four steps.</em>
        </h1>
        <p className={s.intro}>
          Play the tour or choose a step. See what happens before and after a post goes live.
        </p>
        <Tour />
      </section>
      <Questions
        items={[
          [
            'What do I need to connect an account?',
            'Sign in to the social account you manage and make sure you have permission to publish to the page. Approve access on the network’s own authorization screen.',
          ],
          [
            'Can I try the workflow without publishing?',
            'This tour uses sample data. In the workspace, save a post as a draft until you’re ready to choose a time and schedule it.',
          ],
          [
            'What if a post fails?',
            'Open the calendar and check the error on the post. Check the connection, permissions and media requirements before trying again.',
          ],
        ]}
      />
      <section className={s.close}>
        <h2>Plan your first week</h2>
        <a className={s.button} href="/pricing">
          Find a plan →
        </a>
        <a className={s.button} href="/auth">
          Free Trial →
        </a>
        <TrialNote />
      </section>
    </>
  );
}
