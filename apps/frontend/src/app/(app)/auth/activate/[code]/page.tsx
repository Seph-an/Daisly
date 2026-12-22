export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { AfterActivate } from '@gitroom/frontend/components/auth/after.activate';
export const metadata: Metadata = {
  title: 'Activate your account',
  description:
    'Verify your email address to activate your DaislyPost account.',
};
export default async function Auth() {
  return <AfterActivate />;
}
