export const dynamic = 'force-dynamic';
import { Login } from '@gitroom/frontend/components/auth/login';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Sign in',
  description:
    'Sign in to DaislyPost to manage your social media calendar, schedule posts, and track performance across your channels.',
};
export default async function Auth() {
  return <Login />;
}
