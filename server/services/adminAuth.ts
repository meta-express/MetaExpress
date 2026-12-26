import { getSupabaseServerClient } from './subscriptionStore.js';

// Verifies the caller's Supabase JWT and checks admin/super_admin role in the DB.
// Returns null when allowed, or an error object with HTTP status.
export async function requireAdmin(
  authHeader?: string
): Promise<null | { status: number; error: string }> {
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { status: 401, error: 'Login required.' };
  }

  const supabase = getSupabaseServerClient();
  const { data: userData, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userData?.user) {
    return { status: 401, error: 'Invalid or expired session.' };
  }

  const { data: isAdmin, error: roleErr } = await supabase.rpc('is_admin_or_super_admin', {
    lookup_uid: userData.user.id,
  });
  if (roleErr || isAdmin !== true) {
    return { status: 403, error: 'Admin access required.' };
  }

  return null;
}
