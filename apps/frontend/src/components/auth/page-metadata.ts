import type { Metadata } from 'next';

export function authMetadata(signUp: boolean): Metadata {
  const title = signUp ? 'Create your account' : 'Sign in';
  const description = signUp
    ? 'Create a DaislyPost account to connect your social channels, plan content, and schedule posts from one shared calendar.'
    : 'Sign in to DaislyPost to manage your social media calendar, schedule posts across channels, and track performance.';
  const path = signUp ? '/auth' : '/auth/login';
  const origin = process.env.FRONTEND_URL || process.env.MAIN_URL;
  const share = {
    title: `${title} | DaislyPost Social Media Scheduler`,
    description,
    images: [{ url: '/digital-daisy.png', width: 512, height: 512, alt: 'DaislyPost' }],
  };

  return {
    title: { absolute: share.title },
    description,
    robots: { index: !signUp || process.env.DISABLE_REGISTRATION !== 'true', follow: true },
    ...(origin && {
      metadataBase: new URL(origin),
      alternates: { canonical: path },
      openGraph: { ...share, type: 'website', siteName: 'DaislyPost', url: path },
      twitter: { ...share, card: 'summary' },
    }),
  };
}
