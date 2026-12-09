import { GlossaryList } from "@/components/GlossaryList";
import { PlusPrompt } from "@/components/PlusPrompt";
import { getGlossary, getLearnedSlugs, getViewer } from "@/lib/data";

export const metadata = { title: "Glossary · Decoded" };

export default async function Glossary() {
  const viewer = await getViewer();
  const [{ terms, total }, learned] = await Promise.all([getGlossary(viewer.plus), viewer.user ? getLearnedSlugs() : Promise.resolve([] as string[])]);
  const hidden = total - terms.length;
  return (
    <div className="mx-auto max-w-3xl">
      <p className="label">Glossary</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Money words, in plain English</h1>
      <p className="mt-2 text-ink-2">
        {!terms.length
          ? "Every money word we explain in a story lands here."
          : viewer.plus
            ? `Every term we've explained in a story so far. ${total} and counting.`
            : `The ${terms.length} newest terms from our stories${hidden > 0 ? `, out of ${total}` : ""}.`}
      </p>
      <GlossaryList terms={terms} searchable={viewer.plus} learned={learned} />
      {!viewer.plus && hidden > 0 && (
        <PlusPrompt
          className="mt-8"
          title={`Unlock ${hidden} more terms`}
          body="Decoded Plus opens the whole glossary, with search, so you can look up any money word we've ever explained."
          signedIn={!!viewer.user}
        />
      )}
    </div>
  );
}
