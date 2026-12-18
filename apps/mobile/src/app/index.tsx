import { Redirect } from 'expo-router';
import { homeFor, useAuth } from '@/store/auth';

/** Role-based landing: OWNER → /owner, STAFF → /staff, CUSTOMER → /customer. */
export default function Index() {
  const role = useAuth((s) => s.profile?.role);
  return <Redirect href={homeFor(role)} />;
}
