import { Playground } from "./Playground";

export const metadata = {
  title: "Money Playground · Decoded",
  description: "Try out compound interest, budgeting, retirement savings, student loans, credit cards and inflation with simple calculators.",
};

export default function PlaygroundPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="label">Money Playground</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Try it with numbers</h1>
      <p className="mt-2 text-ink-2">
        Move the numbers and see what happens. Nothing here is saved or shared. These are simple estimates for learning, not financial advice.
      </p>
      <Playground />
    </div>
  );
}
