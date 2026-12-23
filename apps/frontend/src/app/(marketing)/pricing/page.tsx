import { Finder } from './finder';
import { pricing } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { marketingMetadata, Questions, TrialNote } from '../shared';
import s from '../site.module.css';

export function generateMetadata() {
  return marketingMetadata('/pricing');
}

const audiences = {
  Standard: 'For a solo creator or a local business.',
  Team: 'For collaborators sharing a calendar.',
  Pro: 'For agencies managing several brands.',
  Ultimate: 'For large portfolios and frequent campaigns.',
};

const plans = Object.entries(audiences).map(([name, copy]) => ({
  name,
  copy,
  plan: pricing[name.toUpperCase()],
}));

export default function Pricing() {
  return (
    <>
      <section className={s.pricing}>
        <p className={s.label}>Pricing</p>
        <h1>
          Room for <em>every channel.</em>
        </h1>
        <p className={s.intro}>
          Count the accounts and pages you manage, then choose the team access and automation
          you need.
        </p>
        <TrialNote />
        <Finder
          plans={plans.map(({ name, plan }) => ({
            name,
            channels: plan.channel!,
            shared: plan.team_members,
            feeds: plan.autoPost,
          }))}
        />
        <fieldset className={s.comparison}>
          <legend>Billing frequency in US dollars</legend>
          <label>
            <input type="radio" name="period" value="month" defaultChecked />
            Monthly
          </label>
          <label>
            <input type="radio" name="period" value="year" />
            Yearly
          </label>
          <div className={s.plans}>
            {plans.map(({ name, copy, plan }) => {
              return (
                <article key={name} id={name} tabIndex={-1}>
                  <h2>{name}</h2>
                  <p>{copy}</p>
                  <div className={s.month}>
                    <strong>${plan.month_price}</strong> / month
                    <small>Billed monthly in USD</small>
                  </div>
                  <div className={s.year}>
                    <strong>${plan.year_price}</strong> / year
                    <small>Save ${plan.month_price * 12 - plan.year_price} USD per year</small>
                  </div>
                  <ul>
                    <li>Up to {plan.channel} channels</li>
                    <li>{plan.team_members ? 'Shared team access' : 'Individual access'}</li>
                    <li>Calendar, publishing and media library</li>
                    <li>Analytics on supported networks</li>
                    {plan.ai && <li>AI writing assistance</li>}
                    {plan.autoPost && <li>Automatic RSS drafts</li>}
                    <li>
                      {plan.automation_runs.toLocaleString('en-US')} comment automation runs
                      per month
                    </li>
                    <li>{plan.clipping_minutes} minutes of video clipping per month</li>
                    <li>{plan.webhooks.toLocaleString('en-US')} webhooks</li>
                  </ul>
                  <a className={s.button} href="/auth">
                    Free Trial →
                  </a>
                </article>
              );
            })}
          </div>
        </fieldset>
        <div className={s.future}>
          <h2>Explore two service concepts</h2>
          <p>
            WhatsApp account management and a dedicated social media manager are under
            consideration. Neither is included in current plans or available to buy. Pricing
            has not been set.
          </p>
          <a href="/features/whatsapp">Try the sample chat →</a>
          <a href="/features/managed-social">Build a sample brief →</a>
        </div>
      </section>
      <Questions
        items={[
          [
            'How do I count my channels?',
            'Count each account or page you connect. Two brands with Instagram, LinkedIn and Facebook profiles each need six channels. Team covers that example.',
          ],
          [
            'What changes when I select yearly billing?',
            'The cards show the full annual charge in US dollars. Savings compare one annual payment with twelve monthly payments for the same plan.',
          ],
          [
            'What is a comment automation run?',
            'One run means one person receives an automated reply on one post. If 50 people each get a reply on your launch post, that uses 50 runs.',
          ],
          [
            'Do I need a team plan to schedule a post?',
            'No. Standard includes scheduling. Team, Pro and Ultimate add shared access and automatic drafts from RSS feeds.',
          ],
          [
            'Does a subscription include a social media manager?',
            'The listed subscriptions are for software. The managed service demo illustrates a possible separate service with a person reviewing your content.',
          ],
          [
            'Can I use AI without giving it publishing control?',
            'Yes. Use writing assistance to draft a caption, edit it and decide when to schedule it yourself.',
          ],
          [
            'Does this page start a subscription?',
            'No. The billing selector only compares prices. Free Trial takes you to registration, where availability depends on whether sign-ups are open.',
          ],
        ]}
      />
      <section className={s.close}>
        <h2>See what a week looks like</h2>
        <a className={s.button} href="/#demo">
          Explore the calendar →
        </a>
      </section>
    </>
  );
}
