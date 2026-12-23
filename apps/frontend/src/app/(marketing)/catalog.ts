import type { Feature } from '../../feature-routes';

type Guide = {
  name: string;
  title: string;
  summary: string;
  icon: string;
  steps: [string, string, string];
  tip: string;
  preview?: boolean;
};

export const guides: Record<Feature, Guide> = {
  'ai-writing': {
    name: 'AI content studio',
    title: 'Turn a rough idea into a first draft',
    summary:
      'Give your writing assistant a topic, an audience and a goal. Shape the result into a caption that sounds like your brand.',
    icon: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5ZM4 2v4M2 4h4',
    steps: [
      'Start with one real detail, such as a new departure date or a product benefit.',
      'Ask for a short hook and a longer explanation for different channels.',
      'Check every claim, link and date. Edit the language before scheduling.',
    ],
    tip: 'Add a sentence you already like to your brief. It gives the assistant a better example of your voice than a list of adjectives.',
  },
  calendar: {
    name: 'Content calendar',
    title: 'Spot a crowded week before it starts',
    summary:
      'Switch between day, week, month and list views. Filter by channel and move posts when plans change.',
    icon: 'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16M8 15h3m2 0h3',
    steps: [
      'Scan the month for launches and deadlines.',
      'Filter the week by account to find gaps or collisions.',
      'Drag a scheduled post to an open slot and review its new date.',
    ],
    tip: 'Leave a free slot after an announcement. It gives you room to answer a question your audience actually asked.',
  },
  publishing: {
    name: 'Scheduling & publishing',
    title: 'Choose a time and let the post go live',
    summary:
      'Prepare channel-specific posts in advance. DaislyPost publishes them at the scheduled time where the network allows it.',
    icon: 'M3 11 21 3l-7 18-3-8-8-2Zm8 2L21 3',
    steps: [
      'Choose an account and adapt your caption to the network.',
      'Check the preview, publishing time and time zone before scheduling.',
      'Review the post status. Follow any instructions for formats that need a final step in the social app.',
    ],
    tip: 'Schedule the first announcement for a time when someone on your team can answer comments.',
  },
  'media-library': {
    name: 'Media library',
    title: 'Give a good asset a second life',
    summary:
      'Keep photos and clips alongside your drafts. Reuse an existing asset for a follow-up without asking a teammate to resend it.',
    icon: 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1',
    steps: [
      'Upload a photo or clip you have permission to publish.',
      'Choose it from your library when you create a draft.',
      'Check the crop on each network and adjust your post before publishing.',
    ],
    tip: 'Keep faces, products and important text close to the centre so the image still works in a narrower crop.',
  },
  teamwork: {
    name: 'Team workspace',
    title: 'Hand off a draft without losing context',
    summary:
      'Invite collaborators into a shared workspace. See what is still in draft, what is scheduled and what has already gone out.',
    icon: 'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 20v-1a7 5 0 0 1 14 0v1M19 6v6m-3-3h6',
    steps: [
      'Invite the people who prepare and publish your content.',
      'Save unfinished posts as drafts so the team can find them.',
      'Agree who will make the final check and move the post onto the schedule.',
    ],
    tip: 'Use a separate workspace for each client when the people who should see each calendar are different.',
  },
  analytics: {
    name: 'Social analytics',
    title: 'Decide what to publish next',
    summary:
      'Compare results on supported networks. Find which posts reached new people and which gave followers a reason to respond.',
    icon: 'M4 4v16h17M8 15v-4m5 4V6m5 9V9',
    steps: [
      'Start with a goal such as reach or replies.',
      'Compare similar posts from the same account over the same period.',
      'Repeat one promising idea and change a single detail so you can learn what worked.',
    ],
    tip: 'A post with fewer views can still start more conversations. Choose a metric that matches the job of the post.',
  },
  'comment-automation': {
    name: 'Comment automation',
    title: 'Answer repeated questions while interest is high',
    summary:
      'Set up replies for common requests on supported channels. Leave questions that need judgement for a person.',
    icon: 'M4 4h16v13H9l-5 4ZM8 9h8M8 13h5',
    steps: [
      'Choose a post where people ask for the same resource.',
      'Pick a specific keyword and write a helpful reply.',
      'Check the automation results and follow up on questions outside the rule.',
    ],
    tip: 'Avoid broad triggers like “yes”. A specific word such as “itinerary” makes accidental replies less likely.',
  },
  'rss-drafts': {
    name: 'RSS to drafts',
    title: 'Turn new articles into social drafts',
    summary:
      'Connect an RSS feed to bring new articles into your publishing workflow. Review each draft and add your point of view.',
    icon: 'M4 5a15 15 0 0 1 15 15M4 11a9 9 0 0 1 9 9M5 18a1 1 0 1 1 0 2 1 1 0 1 1 0-2',
    steps: [
      'Choose the RSS address of a blog or publication you manage.',
      'Set up the feed in Auto Post and choose the channels you want to prepare drafts for.',
      'Check the title, link and opening sentence before scheduling the draft.',
    ],
    tip: 'Add a useful takeaway to the social post so readers learn something even before they open the link.',
  },
  whatsapp: {
    name: 'WhatsApp assistant',
    title: 'Run your calendar from a conversation',
    summary:
      'Explore a proposed WhatsApp assistant that could draft, schedule or publish a post with your confirmation and answer questions about performance.',
    icon: 'M4 17a9 9 0 1 1 4 3l-6 2 2-5ZM8 8q0 8 8 8M8 8h2l1 3-2 1m7 4v-2l-3-1-1 2',
    steps: [
      'Send a brief or ask for a weekly report from a linked number.',
      'Review the channel, content and time in the conversation.',
      'Confirm a publishing request or ask a follow-up about a result.',
    ],
    tip: 'This is a product concept. The sample conversation runs in your browser and never connects to WhatsApp or a social account.',
    preview: true,
  },
  'managed-social': {
    name: 'Managed social service',
    title: 'Set the direction. Let a team handle the calendar.',
    summary:
      'Explore a proposed service where a dedicated team plans, writes and schedules posts on your behalf, with you choosing how much to review.',
    icon: 'M3 7h18v13H3zM8 7V4h8v3M3 12q9 5 18 0M12 12v4',
    steps: [
      'Share campaign goals, brand guidelines and topics that need your approval.',
      'Review a proposed calendar and agree who can publish each type of post.',
      'Receive a performance recap and decide what the team should adjust next.',
    ],
    tip: 'This service is a concept. No manager is assigned, no account access is requested and no fee is charged.',
    preview: true,
  },
};
