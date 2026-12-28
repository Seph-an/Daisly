'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import s from './site.module.css';

const posts = [
  ['Mon', '14', 'instagram', 'Instagram', '9:00 AM', 'The coast is calling', 'Three quiet beaches for your next long weekend. Save this guide for Friday.'],
  ['Tue', '15', 'x', 'X', '11:30 AM', 'Behind the itinerary', 'Meet the local guides who helped us map a slower route along the coast.'],
  ['Wed', '16', 'youtube', 'YouTube', '1:00 PM', 'A weekend by the sea', 'Watch our two-day trip unfold with a sunrise walk, a market stop and a sunset swim.'],
  ['Thu', '17', 'tiktok', 'TikTok', '5:15 PM', 'Pack for two nights', 'One bag, two days, three swims. Here’s what made the cut.'],
  ['Fri', '18', 'pinterest', 'Pinterest', '8:30 AM', 'Pick your first stop', 'A swim before breakfast or coffee at the harbour? Tell us how you start your holiday.'],
];

const ROTATION_INTERVAL_MS = 6500;

export function Campaign() {
  const [selected, select] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setIsPlaying(!preference.matches);
    syncPreference();
    preference.addEventListener('change', syncPreference);
    return () => preference.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setTimeout(() => {
      select((day) => (day + 1) % posts.length);
    }, ROTATION_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, selected]);

  return (
    <div className={s.scene} id="demo">
      <div className={s.calendar}>
        <div className={s.bar}>
          <span>Coastal escapes</span>
          <span>Sample week</span>
        </div>
        <div role="group" aria-label="Choose a sample post" className={s.days}>
          {posts.map(([day, date, logo, name], i) => (
            <button type="button" key={day} onClick={() => select(i)}
              aria-label={day + ' ' + date + ', ' + name} aria-pressed={selected === i}>
              {day}<b>{date}</b>
              <Image src={'/icons/platforms/' + logo + '.png'} width={21} height={21} alt="" unoptimized />
            </button>
          ))}
        </div>
        <article className={s.post} aria-live={isPlaying ? 'off' : 'polite'} aria-atomic="true">
          <div className={s.landscape}>
            <Image src="/coast.svg" alt="" fill unoptimized />
            <span>Scheduled</span>
          </div>
          <div className={s.preview}>
            {posts.map(([day, , icon, channel, time, title, caption], i) => (
              <div key={day} className={s.previewPanel} aria-hidden={selected !== i}>
                <div className={s.byline}>
                  <Image src={'/icons/platforms/' + icon + '.png'} width={20} height={20} alt="" unoptimized />
                  {channel}<span>{time}</span>
                </div>
                <strong>{title}</strong>
                <p>{caption}</p>
              </div>
            ))}
          </div>
        </article>
      </div>
      <div className={s.hint}>
        <button
          type="button"
          className={s.rotation}
          data-playing={isPlaying}
          aria-label={isPlaying ? 'Pause rotation' : 'Play rotation'}
          onClick={() => setIsPlaying((playing) => !playing)}
        />
      </div>
    </div>
  );
}
