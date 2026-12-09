import "server-only";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Checked } from "./QuizClient";

/** Today's answers the signed-in reader already locked in, limited to `questionIds`, with the right answer and explanation. */
export async function lockedAnswers(date: string, questionIds: string[]): Promise<Record<string, Checked>> {
  const locked: Record<string, Checked> = {};
  if (!questionIds.length) return locked;
  const db = await createClient();
  const { data: responses } = await db.from("quiz_responses").select("question_id, chosen").eq("feed_date", date).in("question_id", questionIds);
  const admin = createAdminClient();
  if (!responses?.length || !admin) return locked;
  const { data: keys } = await admin
    .from("quiz_questions")
    .select("id, answer_index, explanation")
    .in("id", responses.map((r) => r.question_id as string));
  for (const k of keys ?? []) {
    const chosen = responses.find((r) => r.question_id === k.id)!.chosen as number;
    locked[k.id as string] = { chosen, answer_index: k.answer_index as number, correct: chosen === k.answer_index, explanation: k.explanation as string };
  }
  return locked;
}
