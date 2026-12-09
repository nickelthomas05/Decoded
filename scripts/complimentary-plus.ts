/**
 * Give or take away free ("complimentary") Plus. The person must have signed in to Decoded at least once.
 *   npm run plus:grant -- someone@example.com                 Plus with no end date
 *   npm run plus:grant -- someone@example.com --days 30       Plus for 30 days
 *   npm run plus:grant -- someone@example.com --note "beta tester"
 *   npm run plus:revoke -- someone@example.com
 *   npm run plus:list
 */
import { scriptAdminClient } from "../lib/store";

const [command, ...rest] = process.argv.slice(2);
const flag = (name: string) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
const email = rest.find((a) => a.includes("@"))?.trim().toLowerCase();

async function main() {
  const db = scriptAdminClient();
  if (!db) return console.log("Supabase isn't configured in .env.local.");

  // Map user ids to emails (fine at this size: one page holds 1,000 accounts).
  const users: { id: string; email: string }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`list accounts: ${error.message}`);
    users.push(...data.users.map((u) => ({ id: u.id, email: (u.email ?? "").toLowerCase() })));
    if (data.users.length < 1000) break;
  }

  if (command === "list") {
    const { data } = await db.from("complimentary_plus").select("user_id, note, granted_at, expires_at").order("granted_at");
    if (!data?.length) return console.log("No one has complimentary Plus yet.");
    for (const r of data) {
      const who = users.find((u) => u.id === r.user_id)?.email ?? r.user_id;
      const until = r.expires_at ? `until ${String(r.expires_at).slice(0, 10)}` : "no end date";
      console.log(`- ${who} · ${until}${r.note ? ` · ${r.note}` : ""}`);
    }
    return;
  }

  if (!email) return console.log("Add the person's email, e.g. npm run plus:grant -- someone@example.com");
  const user = users.find((u) => u.email === email);
  if (!user) return console.log(`No Decoded account uses ${email}. Ask them to sign in once, then run this again.`);

  if (command === "grant") {
    const days = flag("days") ? Number(flag("days")) : null;
    if (days !== null && !(days > 0)) return console.log("--days needs a positive number.");
    const expires_at = days ? new Date(Date.now() + days * 86400e3).toISOString() : null;
    const { error } = await db.from("complimentary_plus").upsert({ user_id: user.id, note: flag("note") ?? null, expires_at, granted_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return console.log(`${email} now has complimentary Plus${expires_at ? ` until ${expires_at.slice(0, 10)}` : " with no end date"}.`);
  }
  if (command === "revoke") {
    const { error, count } = await db.from("complimentary_plus").delete({ count: "exact" }).eq("user_id", user.id);
    if (error) throw new Error(error.message);
    return console.log(count ? `Removed complimentary Plus from ${email}.` : `${email} didn't have complimentary Plus.`);
  }
  console.log("Use grant, revoke or list.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
