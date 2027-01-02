import { createClient } from "@supabase/supabase-js";

export async function mailAccess(request) {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: { user } } = await db.auth.getUser(auth.slice(7));
  if (!user) return null;
  const { data: operator } = await db.from("webmail_operators").select("user_id").eq("user_id",user.id).maybeSingle();
  if (!operator) return null;
  const { data } = await db.from("profiles").select("id").eq("id",user.id)
    .eq("is_platform_admin",true).eq("account_status","active").maybeSingle();
  return data ? db : null;
}
