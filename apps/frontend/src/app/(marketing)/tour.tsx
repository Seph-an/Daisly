'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import s from './site.module.css';

const chapters = [
  [
    'Connect a channel',
    'Open Channels, choose a network and approve access in the official account window.',
  ],
  [
    'Prepare a draft',
    'Choose a photo and write your caption. Adapt the message for each channel and check the preview.',
  ],
  [
    'Set a time',
    'Choose a date in the calendar, confirm your time zone and schedule the post.',
  ],
  [
    'Learn from results',
    'Check the published post and compare responses. Use the most common question as your next topic.',
  ],
];

export function Tour() {
  const [chapter, go] = useState(0);
  const [playing, play] = useState(false);
  const [visible, show] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => show(entry.isIntersecting));
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = window.setTimeout(() => {
      if (chapter === chapters.length - 1) play(false);
      else go(chapter + 1);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [chapter, playing, visible]);

  return (
    <div className={s.tour} ref={root}>
      <div className={s.scene}>
        <div className={s.simulator}>
          <div className={s.bar}>
            <span>DaislyPost</span>
            <span>Step {chapter + 1} of 4</span>
          </div>
          <div className={s.stage} key={chapter}>
            {chapter === 0 &&
              ['instagram', 'linkedin', 'pinterest'].map((name) => (
                <div className={s.account} key={name}>
                  <Image
                    src={'/icons/platforms/' + name + '.png'}
                    width={32}
                    height={32}
                    alt=""
                    unoptimized
                  />
                  {name === 'linkedin'
                    ? 'LinkedIn'
                    : name === 'instagram'
                      ? 'Instagram'
                      : 'Pinterest'}
                  <span>✓ Connected</span>
                </div>
              ))}
            {chapter === 1 && (
              <>
                <Image
                  src="/coast.svg"
                  alt="Coastal sunset"
                  width={320}
                  height={124}
                  unoptimized
                />
                <b>Three quiet beaches for your next long weekend.</b>
                <span>Draft saved</span>
              </>
            )}
            {chapter === 2 && (
              <>
                <b>Choose a day</b>
                <div className={s.slots}>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
                <p className={s.success}>✓ Scheduled · Friday at 9 AM</p>
              </>
            )}
            {chapter === 3 && (
              <>
                <b>Weekend guide · Published</b>
                <div className={s.stat}>
                  Reach <b>2,340</b>
                  <div />
                </div>
                <div className={s.stat}>
                  Replies <b>58</b>
                  <div style={{ width: '62%' }} />
                </div>
                <p>Next idea · What to pack for the coast</p>
              </>
            )}
          </div>
          <div className={s.controls}>
            <button
              type="button"
              className={s.button}
              onClick={() => {
                if (!playing && chapter === chapters.length - 1) go(0);
                play(!playing);
              }}
            >
              {playing ? 'Pause' : chapter === 3 ? 'Replay' : 'Play tour'}
            </button>
            <button
              type="button"
              className={s.secondary}
              onClick={() => {
                play(false);
                go((chapter + 1) % chapters.length);
              }}
            >
              {chapter === 3 ? 'Restart' : 'Next →'}
            </button>
          </div>
        </div>
        <p className={s.hint}>A guided example with sample data</p>
      </div>
      <div className={s.chapters}>
        {chapters.map(([name, text], i) => (
          <button
            type="button"
            key={name}
            aria-pressed={i === chapter}
            onClick={() => {
              play(false);
              go(i);
            }}
          >
            <b>
              0{i + 1} · {name}
            </b>
            <span>{text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
