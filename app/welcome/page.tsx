import { redirect } from "next/navigation";
import { getViewer } from "@/lib/data";
import { KNOWLEDGE_QUESTIONS } from "@/lib/onboarding";
import { CATEGORIES } from "@/lib/schemas";
import { WelcomeClient } from "./WelcomeClient";

export const metadata = { title: "Set up your briefing · Decoded" };

export default async function Welcome() {
  const viewer = await getViewer();
  if (!viewer.user) redirect("/login?next=/welcome");
  // Answers stay on the server: the browser only gets the questions and options.
  const questions = KNOWLEDGE_QUESTIONS.map(({ id, question, options }) => ({ id, question, options: [...options] }));
  return (
    <div className="mx-auto max-w-2xl">
      <p className="label">One-minute setup</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Make Decoded yours</h1>
      <p className="mt-2 text-ink-2">A few quick questions so we can match stories to what you already know and what you care about. There are no wrong answers here.</p>
      <WelcomeClient
        questions={questions}
        categories={[...CATEGORIES]}
        initial={{ age: viewer.profile?.age_range ?? null, topics: viewer.profile?.topics ?? [] }}
      />
    </div>
  );
}
