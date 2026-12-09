import { NextResponse } from "next/server";
import { unsubscribeByToken } from "@/lib/email-settings";

/** Email apps' one-click unsubscribe (List-Unsubscribe-Post) sends a POST here. */
export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const ok = await unsubscribeByToken(token);
  return new NextResponse(ok ? "Unsubscribed" : "Link not recognized", { status: ok ? 200 : 400 });
}

/** A plain click goes to a page with a confirm button, so link scanners can't unsubscribe people by accident. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  return NextResponse.redirect(new URL(`/email/unsubscribe?token=${encodeURIComponent(token)}`, url.origin));
}
