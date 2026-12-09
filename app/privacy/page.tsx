import type { ReactNode } from "react";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata = { title: "Privacy Policy · Decoded", description: "What Decoded collects, why, and how to get it deleted." };

const UPDATED = "December 8, 2026";

export default function Privacy() {
  const contact = CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-signal hover:underline">
      {CONTACT_EMAIL}
    </a>
  ) : (
    <strong>the contact email listed on this page</strong>
  );

  return (
    <article className="mx-auto max-w-2xl">
      <p className="label">Legal</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>

      <div className="card mt-6 bg-signal-soft p-5">
        <p className="font-semibold">The short version</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
          <li>You can read Decoded without an account. We don&apos;t track you with ads or analytics.</li>
          <li>If you sign up, we keep your email and your learning progress so the app can remember it.</li>
          <li>Card details go straight to Stripe. We never see or store them.</li>
          <li>We never sell your information or share it for advertising.</li>
          <li>You can ask us to delete your account and data at any time.</li>
        </ul>
      </div>

      <Section title="Who we are">
        Decoded (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is a website that explains financial news in plain English. This policy covers decoded-phi.vercel.app
        and any future Decoded website, app or email. Questions about privacy go to {contact}.
      </Section>

      <Section title="What we collect">
        <p>
          <strong>If you just read.</strong> Nothing that identifies you. We set one small cookie to remember whether you prefer the Simple or Detailed
          version of stories. Our hosting provider keeps standard server logs (like IP address and browser type) for security, for a short time.
        </p>
        <p>
          <strong>If you create an account.</strong> We store:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your email address, and sign-in cookies that keep you logged in.</li>
          <li>Your answers to the setup questions: age range, how much you know about money, and the topics you picked.</li>
          <li>Your learning progress: quiz answers and scores, your streak, your knowledge level, and the words you&apos;ve learned.</li>
          <li>Your settings, like reading level and whether you want the daily email.</li>
        </ul>
        <p>
          <strong>If you buy Decoded Plus.</strong> Payments are handled by Stripe. We receive your Stripe customer ID, your plan, and whether your
          subscription is active. Your card number never touches our servers.
        </p>
        <p>
          <strong>If you get the daily email.</strong> We record which day&apos;s email was sent to you so you don&apos;t get it twice.
        </p>
      </Section>

      <Section title="How we use it">
        <ul className="list-disc space-y-1 pl-5">
          <li>To run the app: sign you in, save your progress, pick stories for you, and stop highlighting words you already know.</li>
          <li>To bill you for Plus and give you access to it.</li>
          <li>To send the daily briefing email, only if you turn it on, and account emails like sign-in links.</li>
          <li>To keep the service secure and fix problems.</li>
        </ul>
        <p>We don&apos;t use your information for advertising, and we don&apos;t make decisions about you that have legal or financial effects.</p>
      </Section>

      <Section title="Who we share it with">
        <p>Only the services that run Decoded for us, and only what each one needs:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Supabase</strong> stores accounts and progress.
          </li>
          <li>
            <strong>Vercel</strong> hosts the website.
          </li>
          <li>
            <strong>Stripe</strong> processes payments.
          </li>
          <li>
            <strong>Resend</strong> delivers emails.
          </li>
        </ul>
        <p>
          The news and market data services we use (Finnhub and Marketaux) never receive any information about you. We may also share information if
          the law requires it. We never sell personal information.
        </p>
      </Section>

      <Section title="The Listen button">
        Most stories come with a recording we make ourselves with an open-source voice, so playing it shares nothing about you. For stories without
        a recording yet, your browser reads the story aloud with its own built-in voice. Some browsers, like Chrome, send the story text to their
        maker&apos;s servers to create that voice. Only the public story text is sent, nothing about you.
      </Section>

      <Section title="How long we keep it">
        We keep your account information while your account is open. If you ask us to delete your account, we delete your profile, progress and email
        settings within 30 days. Stripe keeps payment records for as long as tax and accounting laws require.
      </Section>

      <Section title="Your choices and rights">
        <ul className="list-disc space-y-1 pl-5">
          <li>Turn the daily email off from your progress page or with the unsubscribe link in any email.</li>
          <li>Manage or cancel Plus at any time from your progress page.</li>
          <li>Ask for a copy of your data, ask us to fix it, or ask us to delete your account by emailing {contact}.</li>
        </ul>
        <p>
          Depending on where you live (for example California or the EU), you may have extra rights under local law. We&apos;ll honor those requests
          too, and we won&apos;t treat you differently for making them.
        </p>
      </Section>

      <Section title="Age limit">
        Decoded is for people 16 and older. We don&apos;t knowingly collect information from anyone younger. If you think a child under 16 has signed
        up, email {contact} and we&apos;ll delete the account.
      </Section>

      <Section title="Security">
        Your information is stored with encryption and access controls, and each person can only see their own progress. No system is perfectly
        secure, but we take reasonable steps to protect your information and will tell you if a breach affects you.
      </Section>

      <Section title="Changes">
        If we change this policy, we&apos;ll update the date at the top. For big changes, we&apos;ll also let signed-in readers know in the app or by
        email.
      </Section>

      <p className="mt-10 text-sm text-muted">
        <Link href="/" className="hover:underline">
          ← Back to the briefing
        </Link>
      </p>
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
