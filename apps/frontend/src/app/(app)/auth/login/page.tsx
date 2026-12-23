export const dynamic = 'force-dynamic';
import { Login } from '@gitroom/frontend/components/auth/login';
import { authMetadata } from '@gitroom/frontend/components/auth/page-metadata';
export function generateMetadata() {
  return authMetadata(false);
}

export default async function Auth() {
  return <Login />;
}
