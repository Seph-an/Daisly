'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Feature } from '../../feature-routes';
import { Campaign } from './campaign';
import s from './site.module.css';

function Writer() {
  const [subject, setSubject] = useState('a weekend on the coast');
  const [tone, changeTone] = useState('Warm');
  const topic = subject.trim() || 'your next trip';
  const lines: Record<string, string> = {
    Warm: `Imagine ${topic}. Who would you take along? Send them this idea and pick a date together.`,
    Direct: `Ready for ${topic}? Save this guide and choose your dates today.`,
    Playful: `Your group chat called. It wants ${topic}. Who’s packing first?`,
  };
  return (
    <>
      <label>
        What are you promoting?
        <input
          value={subject}
          maxLength={70}
          onChange={(event) => setSubject(event.target.value)}
        />
      </label>
      <Choices options={Object.keys(lines)} value={tone} choose={changeTone} />
      <div className={s.result} aria-live="polite">
        <b>Caption preview</b>
        <p key={tone}>{lines[tone]}</p>
      </div>
      <small>This example uses writing templates. No prompt is sent to an AI service.</small>
    </>
  );
}

function Choices({
  options,
  value,
  choose,
}: {
  options: string[];
  value: string;
  choose: (v: string) => void;
}) {
  return (
    <div className={s.choices}>
      {options.map((option) => (
        <button
          type="button"
          key={option}
          aria-pressed={option === value}
          onClick={() => choose(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function Queue() {
  const [network, setNetwork] = useState('Instagram');
  const [time, setTime] = useState('09:30');
  const [sent, setSent] = useState(false);
  return (
    <>
      <Choices
        options={['Instagram', 'Pinterest', 'LinkedIn']}
        value={network}
        choose={(value) => {
          setNetwork(value);
          setSent(false);
        }}
      />
      <label>
        Friday · local time
        <input
          type="time"
          value={time}
          onChange={(event) => {
            setTime(event.target.value);
            setSent(false);
          }}
        />
      </label>
      <div className={s.result} aria-live="polite">
        <b>
          {network} · {time || 'Select a time'}
        </b>
        <p>Our weekend guide is ready. Save it for your next trip!</p>
        {sent && <p className={s.success}>✓ Scheduled in this demo for Friday at {time}</p>}
      </div>
      <button className={s.button} disabled={!time} onClick={() => setSent(!sent)}>
        {sent ? 'Undo schedule' : 'Schedule sample post'}
      </button>
    </>
  );
}

function Media() {
  const [crop, setCrop] = useState('Wide');
  return (
    <>
      <Choices options={['Wide', 'Square', 'Portrait']} value={crop} choose={setCrop} />
      <div
        key={crop}
        className={s.crop}
        data-format={crop}
        style={{ aspectRatio: crop === 'Wide' ? '16/9' : crop === 'Square' ? '1' : '4/5' }}
      >
        <Image
          src="/coast.svg"
          alt="Example of a coastal illustration with the selected crop"
          fill
          unoptimized
        />
      </div>
      <small>Compare crops of one library image before choosing your format.</small>
    </>
  );
}

function Team() {
  const [step, setStep] = useState(0);
  return (
    <>
      <b>Friday launch · shared workspace</b>
      <ol className={s.timeline}>
        {[
          'Maya saves a caption as a draft',
          'Sam checks the copy and link',
          'Maya schedules the post for 9 AM',
        ].map((line, i) => (
          <li key={line} aria-current={step === i ? 'step' : undefined}>
            {i < step ? '✓ ' : ''}
            {line}
          </li>
        ))}
      </ol>
      <button className={s.button} onClick={() => setStep((step + 1) % 3)}>
        {['Hand off to Sam', 'Schedule the draft', 'Start again'][step]}
      </button>
    </>
  );
}

function Report() {
  const [metric, setMetric] = useState('Reach');
  const reach = metric === 'Reach';
  const values = reach ? [2340, 1640, 3250] : [58, 96, 42];
  return (
    <>
      <Choices options={['Reach', 'Replies']} value={metric} choose={setMetric} />
      <div className={s.result} aria-live="polite" key={metric}>
        {['Beach guide', 'Packing tips', 'Sunset reel'].map((name, i) => (
          <div className={s.stat} key={name}>
            {name}
            <b>{values[i].toLocaleString('en-US')}</b>
            <div style={{ width: (values[i] / Math.max(...values)) * 100 + '%' }} />
          </div>
        ))}
        <p>
          {reach
            ? 'The sunset reel reached the most people. Try another location next week.'
            : 'Packing tips started more conversations. Turn the top questions into a follow-up.'}
        </p>
      </div>
    </>
  );
}

function Replies() {
  const [comment, setComment] = useState('Can I get the guide?');
  const matches = /\bguide\b/i.test(comment);
  return (
    <>
      <b>Reply when a comment contains “guide”</b>
      <label>
        Try a comment
        <input
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={140}
        />
      </label>
      <Choices
        options={['Guide please!', 'Are pets allowed?']}
        value={comment}
        choose={setComment}
      />
      <div className={s.result} aria-live="polite">
        <b>{matches ? 'Keyword matched' : 'No match'}</b>
        <p>
          {matches
            ? 'Thanks for asking! You’ll find our weekend guide in the first link on our profile.'
            : 'No automatic reply. Leave this question for the team.'}
        </p>
      </div>
    </>
  );
}

const prompts = {
  Schedule: 'Schedule the beach guide on Instagram for Friday at 9 AM.',
  'Post now': 'Publish the beach guide to Pinterest now.',
  Report: 'Which post got the most replies this week?',
};

function Chat() {
  const [message, setMessage] = useState(prompts.Schedule);
  const [draft, setDraft] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const request = message.toLowerCase();
  const report = /report|analytics|replies|reach|performance/.test(request);
  const schedule = /schedule|queue/.test(request);
  const publish = /publish|post/.test(request) && /now|immediately/.test(request);
  const canConfirm =
    !/cancel|stop|don't|do not|never/.test(request) &&
    !report &&
    (schedule || publish) &&
    !!message.match(/instagram|pinterest/i);
  const network = request.includes('pinterest') ? 'Pinterest' : 'Instagram';
  const time =
    request.includes('friday') && /9\s*am/i.test(request) ? 'Friday, 9 AM local time' : '';
  const valid = canConfirm && (!schedule || !!time);
  const answer = report
    ? 'Packing tips led with 96 replies. The beach guide got 58 and the sunset reel got 42. The sunset reel reached 3,250 people.'
    : !canConfirm
      ? 'Try “Schedule on Instagram for Friday at 9 AM”, “Publish to Pinterest now” or “Show my weekly report”.'
      : !valid
        ? 'This sample has one free slot. Try “Schedule on Instagram for Friday at 9 AM”.'
        : `“Three quiet beaches for your next long weekend.”\n\n${network} · ${schedule ? time : 'Immediately'}\nUse the coastal illustration and this caption?`;

  function send(text: string) {
    if (!text.trim()) return;
    setMessage(text.trim());
    setConfirmed(false);
    setDraft('');
  }

  return (
    <>
      <Choices
        options={Object.keys(prompts)}
        value={
          Object.keys(prompts).find(
            (key) => prompts[key as keyof typeof prompts] === message,
          ) || ''
        }
        choose={(key) => send(prompts[key as keyof typeof prompts])}
      />
      <div className={s.chat} key={message} aria-live="polite">
        <p>{message}</p>
        <p>{answer}</p>
        {confirmed && <p>✓ {schedule ? 'Scheduled' : 'Published'} in the simulation.</p>}
      </div>
      {valid && (
        <button className={s.button} onClick={() => setConfirmed(!confirmed)}>
          {confirmed ? 'Reset conversation' : 'Confirm in demo'}
        </button>
      )}
      <form
        className={s.compose}
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
      >
        <input
          aria-label="Sample message"
          value={draft}
          maxLength={160}
          placeholder="Ask for a report…"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button className={s.button} disabled={!draft.trim()}>
          Send
        </button>
      </form>
      <small>
        Scripted demo for the beach guide. Nothing is sent to WhatsApp or published.
      </small>
    </>
  );
}

function Brief() {
  const [posts, setPosts] = useState('3');
  const [review, setReview] = useState('Each post');
  return (
    <>
      <label>
        Posts per week · {posts}
        <input
          type="range"
          min="1"
          max="7"
          value={posts}
          onChange={(event) => setPosts(event.target.value)}
        />
      </label>
      <b>What would you like to approve?</b>
      <Choices options={['Each post', 'Weekly calendar']} value={review} choose={setReview} />
      <div className={s.result} aria-live="polite">
        <b>Your four-week brief</b>
        <p>
          {Number(posts) * 4} posts ·{' '}
          {review === 'Each post'
            ? Number(posts) * 4 + ' individual reviews'
            : '4 calendar reviews'}{' '}
          · 1 performance recap
        </p>
        <p>
          A manager would prepare drafts, collect your feedback and schedule the approved
          posts.
        </p>
      </div>
    </>
  );
}

function Feed() {
  const [article, setArticle] = useState('Beach guide');
  const [draft, setDraft] = useState(false);
  return (
    <>
      <b>Sample feed · Coastal escapes</b>
      <Choices
        options={['Beach guide', 'Packing list']}
        value={article}
        choose={(value) => {
          setArticle(value);
          setDraft(false);
        }}
      />
      <div className={s.result} aria-live="polite">
        <b>{draft ? 'Draft ready for review' : 'New article'}</b>
        <p>
          {article === 'Beach guide'
            ? 'Three quiet beaches near the harbour'
            : 'Seven things to pack for a coastal weekend'}
        </p>
        {draft && (
          <p>
            Read the guide → example.com/{article === 'Beach guide' ? 'beaches' : 'packing'}
          </p>
        )}
      </div>
      <button className={s.button} onClick={() => setDraft(!draft)}>
        {draft ? 'Reset feed' : 'Create sample draft'}
      </button>
    </>
  );
}

const demos = {
  'rss-drafts': Feed,
  'ai-writing': Writer,
  calendar: Campaign,
  publishing: Queue,
  'media-library': Media,
  teamwork: Team,
  analytics: Report,
  'comment-automation': Replies,
  whatsapp: Chat,
  'managed-social': Brief,
};

export function Demo({ slug }: { slug: Feature }) {
  const Example = demos[slug];
  if (slug === 'calendar') return <Campaign />;
  return (
    <div className={s.scene} id="demo">
      <div className={s.simulator}>
        <div className={s.bar}>
          <span>DaislyPost</span>
          <span>Interactive demo</span>
        </div>
        <Example />
      </div>
      <p className={s.hint}>Sample data · No account changes</p>
    </div>
  );
}
