export const featureSlugs = [
  'ai-writing',
  'calendar',
  'publishing',
  'media-library',
  'teamwork',
  'analytics',
  'comment-automation',
  'rss-drafts',
  'whatsapp',
  'managed-social',
] as const;

export type Feature = (typeof featureSlugs)[number];
export const publicFeaturePaths = new Set(featureSlugs.map((slug) => '/features/' + slug));
