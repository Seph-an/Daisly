'use client';

import Image from 'next/image';
import { useState } from 'react';
import s from './site.module.css';

const posts = [
  ['Mon', '14', 'instagram', 'Instagram', '9:00 AM', 'The coast is calling', 'Three quiet beaches for your next long weekend. Save this guide for Friday.'],
  ['Tue', '15', 'linkedin', 'LinkedIn', '11:30 AM', 'Behind the itinerary', 'Meet the local guides who helped us map a slower route along the coast.'],
  ['Wed', '16', 'tiktok', 'TikTok', '5:15 PM', 'Pack for two nights', 'One bag, two days, three swims. Here’s what made the cut.'],
  ['Thu', '17', 'pinterest', 'Pinterest', '1:00 PM', 'A weekend by the sea', 'Pin our two-day itinerary with a sunrise walk, a market stop and a sunset swim.'],
  ['Fri', '18', 'facebook', 'Facebook', '8:30 AM', 'Pick your first stop', 'A swim before breakfast or coffee at the harbour? Tell us how you start your holiday.'],
];

export function Campaign() {
  const [selected, select] = useState(0);
  const [, , icon, channel, time, title, caption] = posts[selected];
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
        <article key={selected} className={s.post} aria-live="polite" aria-atomic="true">
          <div className={s.landscape}>
            <Image src="/coast.svg" alt="" fill unoptimized />
            <span>Scheduled</span>
          </div>
          <div className={s.byline}>
            <Image src={'/icons/platforms/' + icon + '.png'} width={20} height={20} alt="" unoptimized />
            {channel}<span>{time}</span>
          </div>
          <strong>{title}</strong>
          <p>{caption}</p>
        </article>
      </div>
      <p className={s.hint}>Select a day to preview the post</p>
    </div>
  );
}
