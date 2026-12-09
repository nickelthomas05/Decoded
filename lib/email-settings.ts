import "server-only";
import { createAdminClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Turn the daily email off for whoever owns this unsubscribe token. */
export async function unsubscribeByToken(token: string): Promise<boolean> {
  if (!UUID.test(token)) return false;
  const admin = createAdminClient();
  if (!admin) return false;
  const { data } = await admin.from("profiles").update({ email_briefing: false }).eq("email_token", token).select("id");
  return (data?.length ?? 0) > 0;
}
