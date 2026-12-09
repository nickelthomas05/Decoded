# Decoded: Finance news, translated

Decoded is a daily briefing of the biggest financial stories, rewritten in plain English for anyone 16 and up, from students to retirees. It has these features:
- Highlighted terms you can tap for a definition
- A "Why it matters to you" section on each story
- A Simple or Detailed reading level
- The last 7 days of briefings, free
- A daily quiz with streaks
- A live market strip with a "Market weather" summary
- **Decoded Plus** ($4.99/month through Stripe): the Detailed version of every story, the archive beyond the last 7 days, the whole glossary with search, and a weekly recap quiz

Stories come from free sources (Yahoo, Reuters, CNBC, MarketWatch, AP). Each one is an original explanation and links back to the source article. Full articles are never copied.

## Stack
- Next.js 15 and Tailwind 4
- Supabase (auth and Postgres)
- Finnhub (news and quotes)
- Hosted on Vercel

The app itself never calls an AI API.

## How the daily briefing gets written

A scheduled **Claude Code** task runs several times a day on this PC (7 a.m. to 10 p.m. Central, every 3 hours), using your Claude plan, so no API key is needed. It follows [DAILY_BRIEFING.md](DAILY_BRIEFING.md):

1. `npm run briefing:fetch` pulls fresh free-source news from Finnhub. It skips anything already published and writes `briefings/<date>/candidates.json`. Each run may add up to 10 stories, and a day holds up to 45 (see `lib/feed.ts`).
2. Claude picks the top stories. It writes `briefings/<date>/briefing.json` with these parts for each story:
   - the plain-English versions
   - the "why it matters" bullets
   - glossary terms
   - quiz questions
3. `npm run briefing:publish -- --dry-run` checks the file: the schema, whether each URL is one of the candidates, and whether each term appears in the text.
4. `npm run briefing:publish` saves it to Supabase. Running it again is safe.

The Claude desktop app must be open for the task to run. If it's closed when a run is due, the task runs the next time the app opens. You can also run it by hand from the app's scheduled tasks list.

## Setup
1. **Supabase:** Create a new project. Run every file in `supabase/migrations/` in order in its SQL editor, or push them with the Supabase CLI.
2. **Environment:** Copy `.env.example` to `.env.local` and fill in:
   - the Supabase URL, anon key and service-role key
   - `FINNHUB_API_KEY` (free at finnhub.io)
3. **Install and run:** Run `npm install`, then `npm run dev`.

## Payments (Stripe test mode)
1. Create a Stripe account (or use a sandbox). Put the **test** secret key in `.env.local` as `STRIPE_SECRET_KEY`.
2. Run `npm run stripe:setup`. It creates the Decoded Plus product, the $4.99 monthly price, and the Customer Portal settings. Copy the `STRIPE_PORTAL_CONFIGURATION_ID` it prints into `.env.local`.
3. Forward webhooks while you develop:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
   Put the `whsec_...` secret it prints into `.env.local` as `STRIPE_WEBHOOK_SECRET`.
4. On /pricing, click **Join Plus** and pay with test card `4242 4242 4242 4242`. Use any future date and any CVC.

Plus perks are enforced in the database as well as on the page:
- **Archive:** row-level security only returns past briefings to members.
- **Detailed version:** browsers can't read the `detailed` column directly. It comes through `story_detailed()`, which checks membership first.

## Deploy (Vercel)
1. Push to GitHub and import the repo in Vercel.
2. Add the same environment variables.
3. In Supabase → Authentication → URL Configuration, set the Site URL to your Vercel domain.
4. In Stripe → Developers → Webhooks, add `https://<your-domain>/api/stripe/webhook` with these events:
   - `checkout.session.completed`
   - `customer.subscription.*`
   - `invoice.paid`
   - `invoice.payment_failed`

   Put its signing secret into Vercel as `STRIPE_WEBHOOK_SECRET`.

The briefing is still written on this PC and saved to the same Supabase project, so the live site updates too.

## Scripts
- `npm test`: unit tests for the source filter, streak rules, term highlighting and schemas
- `npm run typecheck`, `npm run lint`, `npm run build`
