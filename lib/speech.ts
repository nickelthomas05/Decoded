/** Split into sentences: some browsers stop long utterances partway, and short ones let us show progress. */
export function toSentences(parts: string[]): string[] {
  return parts
    .flatMap((p) => p.replace(/\s+/g, " ").trim().split(/(?<=[.!?]["”’)]*)\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}
