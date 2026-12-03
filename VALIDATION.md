# Decoded: testing, validation and feasibility

This is for rubric item 3 (50 points): evidence, interpretation, limitations and applicability.
The numbers below come from `npm run validate`, run on Decoded's real published stories. The full output is in [validation/results.md](validation/results.md).
To refresh them before the presentation, run `npm run validate` again; every briefing run now keeps its source text, so the sample grows each day.

## 1. What we tested and how

| Question | Method | Data |
|---|---|---|
| Is Decoded easier to read than the original news? | Flesch-Kincaid grade level and Flesch reading ease, two standard readability formulas, applied to the source headline + summary and to Decoded's Simple and Detailed versions | 13 real stories from Dec 1–2, 2026 (Reuters and CNBC via Finnhub) |
| Does Decoded stick to the facts? | Automatic check: every number in Decoded's text must appear in the source; anything unmatched is checked by hand | Same 13 stories |
| Do the learning features work? | Count of finance terms explained and quiz questions; check that correct answers are not always in the same position | Same 13 stories |
| Does the software work? | 32 automated unit tests, a publishing validator, a paywall test, a live payment test | Code, Supabase, Stripe test mode |

## 2. Results

### Readability: Decoded is about three grade levels easier

| | Original source | Decoded Simple | Decoded Detailed |
|---|---|---|---|
| Average grade level | **9.6** | **6.7** | 7.9 |
| Median grade level | 10.0 | 6.6 | |
| Reading ease (0–100, higher is easier) | 50.9 ("fairly difficult") | 72.1 ("fairly easy") | |

- The Simple version scored easier than its source in **11 of 13** stories (85%).
- A grade of 6.7 sits inside our 13-to-24 target audience: a 13-year-old is in about 7th or 8th grade, so the Simple version is readable for our youngest readers.
- The Detailed version (Plus) is a little harder, at grade 7.9, but still easier than the source. That matches its purpose: more depth for older readers.

**Interpretation.** Average sentence length is the same (13.9 words) in both. The gain comes from **shorter, everyday words**: "interest rate hike" explained in plain terms instead of "monetary tightening." That is the jargon problem Decoded set out to solve.

### Accuracy: no invented facts found

- **12 of 13** stories passed the automatic number check outright.
- The 1 flagged story (Volvo sales down 17%) wrote "for about every 100 cars it would have sold before, it sold about 83." We checked it by hand: 100 − 17 = 83, so it is a correct restatement of the source, not an invented number.
- Result after human review: **13 of 13** stories contained no numbers that the source did not support.

### Learning features

- **43 finance terms** explained, about 3.3 per story, each with a tap-to-read definition.
- **26 quiz questions.** Correct answers are spread across choices A/B/C/D as 6 / 10 / 6 / 4, so students can't game the quiz by always picking the same letter.

### Software tests

- **32 automated tests** pass. They cover the news filter, streak logic, term highlighting, the story format, pricing and the readability scorer.
- **Publishing validator.** Every briefing is checked before it goes live: correct format, real source links, no duplicates, and every highlighted term actually appears in the text. In testing it rejected stories with a bad category and with a term that was not in the text.
- **Paywall test.** In a test database transaction, a logged-out visitor and a free account could not read archive stories or the Detailed version; a Plus account could.
- **Payment test.** A Stripe test-mode purchase (card 4242…) completed, the webhook delivered 3 events, and the account switched to Plus automatically.

## 3. Limitations

1. **Small sample.** 13 stories over 2 days. The trend is clear, but more days would make it stronger. The sample grows automatically.
2. **Readability formulas are estimates.** They measure word and sentence length, not whether a reader truly understood. A next step would be a short reader test: give 10 students an original article and the Decoded version, then the same 3 questions.
3. **Headlines.** Decoded writes headlines as full sentences, so they are longer. Across all 48 stories, Decoded's headlines scored grade 9.3 versus 8.4 for the originals (easier in 20 of 48). Short news headlines like "Oil jumps 4%" score well on formulas but are hard for beginners, so we kept the full sentences, but it is a fair trade-off to mention.
4. **Source text only.** Decoded only sees each article's headline and short summary, not the full article. That keeps it legal and accurate, but limits the depth of the Detailed version.
5. **Sources.** The free Finnhub feed is mostly Reuters and CNBC. Paywalled outlets like Bloomberg and the Wall Street Journal are left out on purpose, because readers couldn't open the links.
6. **AI-written content.** Stories are written by Claude and are not reviewed by a human editor before publishing. The validator and the number check catch format and number problems, but not every possible mistake.
7. **Runs on one computer.** New stories are written by a scheduled Claude task on a team member's PC. If that PC is off, that update is skipped.

## 4. Feasibility

### Financial
- **Running cost today: $0/month.** Vercel (hosting), Supabase (database and logins), Finnhub (news and prices) and Stripe (payments) are all on free tiers, and the stories are written with an existing Claude plan.
- **Revenue model:** freemium. The daily briefing is free; Decoded Plus is $4.99/month for the Detailed version, the full archive, the full glossary and a weekly quiz.
- **As a real business**, costs would rise: Vercel's paid plan (the free plan is for non-commercial use), the Claude API instead of a personal plan (priced per word written, roughly a few dollars a month for this volume), possibly a paid news-data license, and Stripe's standard fee of about 2.9% + $0.30 per payment. A few dozen Plus members would cover these.

### Technical
- Already deployed and working at a public URL, with accounts, quizzes, payments and automatic updates.
- **To scale:** move the story-writing job from a PC to a cloud scheduler with the Claude API, so updates never depend on one computer. Supabase and Vercel scale to thousands of users without code changes.

### Regulatory and legal
- **Children's privacy (COPPA).** US law requires parental consent before collecting personal data from children under 13. Decoded avoids this by design: the audience is 13 and up, and sign-up requires confirming you are 13 or older. Reading needs no account at all.
- **Not financial advice.** Decoded explains news. It never tells anyone to buy, sell or hold, and every page says "Educational content, not financial advice." General, impersonal news like this is not regulated as investment advice.
- **Copyright.** Decoded never copies articles. It uses only the headline and short summary the news API provides, writes an original explanation, and links to the original on every story.
- **Payments.** Card details are entered on Stripe's own checkout page and never touch Decoded's servers, so Stripe handles card-security compliance (PCI).
- **Data licensing.** Finnhub's free tier would need to be reviewed, and possibly upgraded, before commercial use.
- **AI transparency.** The site says that stories are explained by AI from the original reporting, and links every source.

## 5. Applicability

Decoded addresses financial literacy, a financial-inclusion problem: young people who never studied finance are shut out of the news that affects their jobs, prices and savings. The same approach (plain-language rewrite, explained terms, a "why it matters" section and a quiz) could serve:
- schools and teachers, as a daily current-events tool;
- banks and credit unions, as a free financial-education feature for young customers;
- adults new to investing or new to the US financial system.

## Credits

News and market data: Finnhub (stories from Reuters, CNBC and other free sources, always linked). Story writing: Claude by Anthropic. Database and logins: Supabase. Payments: Stripe (test mode). Hosting: Vercel. Framework: Next.js. Readability formulas: Flesch reading ease and Flesch-Kincaid grade level.
