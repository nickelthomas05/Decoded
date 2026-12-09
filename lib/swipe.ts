/** Builds the swipe feed: story cards with a quiz, a word and a money fact mixed in so it stays interactive. */

export type DeckStory = { id: string; category: string; importance: number };
export type DeckQuestion = { id: string; storyId: string };

export type Card<S, Q, T> =
  | { kind: "intro"; key: string; count: number }
  | { kind: "story"; key: string; story: S; n: number }
  | { kind: "quiz"; key: string; question: Q }
  | { kind: "word"; key: string; term: T }
  | { kind: "money"; key: string }
  | { kind: "end"; key: string };

/** A quiz card after every QUIZ_EVERY stories, one word card and one money card along the way. */
export const QUIZ_EVERY = 3;
export const WORD_AFTER = 5;
export const MONEY_AFTER = 8;

export function buildDeck<S extends DeckStory, Q extends DeckQuestion, T>(stories: S[], questions: Q[], term: T | null): Card<S, Q, T>[] {
  const deck: Card<S, Q, T>[] = [{ kind: "intro", key: "intro", count: stories.length }];
  const byStory = new Map(questions.map((q) => [q.storyId, q]));
  const asked = new Set<string>();
  stories.forEach((story, i) => {
    deck.push({ kind: "story", key: `s-${story.id}`, story, n: i + 1 });
    const shown = i + 1;
    if (shown % QUIZ_EVERY === 0) {
      // Ask about the biggest of the stories just read that has a question we haven't asked yet.
      const recent = stories.slice(shown - QUIZ_EVERY, shown).sort((a, b) => b.importance - a.importance);
      const q = recent.map((s) => byStory.get(s.id)).find((x) => x && !asked.has(x.id));
      if (q) {
        asked.add(q.id);
        deck.push({ kind: "quiz", key: `q-${q.id}`, question: q });
      }
    }
    if (shown === WORD_AFTER && term) deck.push({ kind: "word", key: "word", term });
    if (shown === MONEY_AFTER) deck.push({ kind: "money", key: "money" });
  });
  deck.push({ kind: "end", key: "end" });
  return deck;
}
