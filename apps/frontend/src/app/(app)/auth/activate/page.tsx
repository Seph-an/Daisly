export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { Activate } from '@gitroom/frontend/components/auth/activate';
export const metadata: Metadata = {
  title: 'Activate your account',
  description:
    'Request a new activation email to finish setting up your DaislyPost account.',
};
export default async function Auth() {
  return <Activate />;
}
