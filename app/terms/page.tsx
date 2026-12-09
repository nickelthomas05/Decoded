import type { ReactNode } from "react";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";
import { formatPrice, PLUS, PLUS_PRICES } from "@/lib/plans";

export const metadata = { title: "Terms of Service · Decoded", description: "The rules for using Decoded and Decoded Plus, including how billing and cancelling work." };

const UPDATED = "December 9, 2026";

export default function Terms() {
  const contact = CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-signal hover:underline">
      {CONTACT_EMAIL}
    </a>
  ) : (
    <strong>the contact email listed on our Privacy page</strong>
  );
  const monthly = formatPrice(PLUS_PRICES.monthly.priceCents);
  const yearly = formatPrice(PLUS_PRICES.yearly.priceCents);

  return (
    <article className="mx-auto max-w-2xl">
      <p className="label">Legal</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>

      <div className="card mt-6 bg-signal-soft p-5">
        <p className="font-semibold">The short version</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
          <li>Decoded explains the news to help you learn. It is not financial advice.</li>
          <li>You need to be 16 or older to use it.</li>
          <li>
            {PLUS.name} renews automatically until you cancel. You can cancel any time, and you keep {PLUS.name} until the end of the period you
            already paid for.
          </li>
          <li>We don&apos;t give refunds for part of a month or year.</li>
          <li>Please don&apos;t copy and republish our explanations.</li>
        </ul>
      </div>

      <Section title="Agreeing to these terms">
        These terms are an agreement between you and Decoded (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By using decoded-phi.vercel.app or any other Decoded
        website, app or email, you agree to them. If you don&apos;t agree, please don&apos;t use Decoded. Our{" "}
        <Link href="/privacy" className="font-semibold text-signal hover:underline">
          Privacy Policy
        </Link>{" "}
        explains what we collect and is part of these terms.
      </Section>

      <Section title="Who can use Decoded">
        You must be at least 16 years old. If you create an account, keep your sign-in email secure and tell us if you think someone else is using your
        account. You are responsible for what happens on your account.
      </Section>

      <Section title="Not financial advice">
        <p>
          Decoded is for learning. Our stories, quizzes, calculators and market numbers explain what is happening and what words mean. They are not
          advice about what to buy, sell or do with your money, and they don&apos;t take your own situation into account.
        </p>
        <p>
          We work hard to be accurate, but news changes quickly, summaries leave things out, and market prices may be delayed or wrong. Check the
          original source and, for big decisions, talk to a qualified professional. You are responsible for your own financial decisions.
        </p>
      </Section>

      <Section title={PLUS.name}>
        <p>
          {PLUS.name} is an optional paid membership. It costs {monthly} a month or {yearly} a year, plus any tax that applies. The price is
          shown before you pay.
        </p>
        <p>
          <strong className="text-ink">It renews automatically.</strong> Your card is charged at the start of each month or year until you cancel. Payments
          are handled by Stripe; we never see your full card number.
        </p>
        <p>
          <strong className="text-ink">Cancel any time.</strong> Go to your{" "}
          <Link href="/me" className="font-semibold text-signal hover:underline">
            account page
          </Link>{" "}
          and choose &ldquo;Manage billing&rdquo;. After you cancel, you won&apos;t be charged again, and you keep {PLUS.name} until the end of the month or
          year you already paid for. We don&apos;t give refunds or credits for unused parts of a billing period. If you were charged by mistake, for example
          twice for the same period, contact us and we will fix it.
        </p>
        <p>
          <strong className="text-ink">Price changes.</strong> If we change the price, we will tell you by email at least 30 days before your next renewal.
          The new price only applies from that renewal, and you can cancel before then.
        </p>
        <p>
          We may change what is included in {PLUS.name} over time. If we ever stop offering it, we will stop charging you and refund any time you paid for
          but can no longer use.
        </p>
      </Section>

      <Section title="Our content">
        <p>
          The explanations, quizzes, glossary, narration and design on Decoded are ours. You are welcome to read them, share links to them and quote a
          sentence or two with credit. Please don&apos;t copy, republish, sell or use them to train other services without our written permission.
        </p>
        <p>
          Each story links to the original article from another publisher. Those articles and websites belong to them, and we aren&apos;t responsible for
          what they say or do.
        </p>
      </Section>

      <Section title="Using Decoded fairly">
        Please don&apos;t break the law using Decoded, try to get into accounts or systems that aren&apos;t yours, overload the site with automated requests,
        scrape it in bulk, or interfere with other readers. We may suspend or close accounts that do. You can stop using Decoded and ask us to delete your
        account at any time.
      </Section>

      <Section title="If something goes wrong">
        <p>
          Decoded is provided &ldquo;as is.&rdquo; We don&apos;t promise it will always be available, error-free or up to date. To the extent the law
          allows, we aren&apos;t liable for losses that come from using Decoded or relying on it, including investment or trading losses.
        </p>
        <p>
          If we are found liable for anything, our total responsibility is limited to the amount you paid us in the 12 months before the problem, or $10 if
          you haven&apos;t paid us anything. Some places don&apos;t allow these limits, so they may not all apply to you.
        </p>
      </Section>

      <Section title="Changes to these terms">
        We may update these terms as Decoded grows. We will change the date at the top, and if a change is important (for example, to how billing works),
        we will tell members by email before it takes effect. Using Decoded after a change means you accept the new terms.
      </Section>

      <Section title="Contact">Questions about these terms or your membership go to {contact}.</Section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <div className="mt-2 space-y-3 leading-relaxed text-ink-2">{children}</div>
    </section>
  );
}
