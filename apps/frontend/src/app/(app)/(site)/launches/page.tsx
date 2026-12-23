export const dynamic = 'force-dynamic';
import { LaunchesComponent } from '@gitroom/frontend/components/launches/launches.component';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Social Media Calendar',
  description: 'Plan, review, and schedule posts for your connected social channels in the DaislyPost calendar.',
};
export default async function Index() {
  return <LaunchesComponent />;
}
