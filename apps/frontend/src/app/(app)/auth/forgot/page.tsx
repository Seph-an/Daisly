export const dynamic = 'force-dynamic';
import { Forgot } from '@gitroom/frontend/components/auth/forgot';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Forgot password',
  description:
    'Request a password reset link for your DaislyPost account.',
};
export default async function Auth() {
  return <Forgot />;
}
