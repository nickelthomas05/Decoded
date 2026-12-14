"use client";

import { useId, useState, type ReactNode } from "react";
import { CreditCard, GraduationCap, Landmark, PiggyBank, ShoppingCart, Wallet } from "lucide-react";
import { duration, fiftyThirtyTwenty, fourPercentMonthly, growSavings, inflate, inTodaysDollars, money, monthlyPayment, payoff } from "@/lib/playground";

const TOOLS = [
  { id: "grow", label: "Grow savings", icon: PiggyBank },
  { id: "budget", label: "Budget", icon: Wallet },
  { id: "retire", label: "Retirement", icon: Landmark },
  { id: "loan", label: "Student loans", icon: GraduationCap },
  { id: "card", label: "Credit cards", icon: CreditCard },
  { id: "inflation", label: "Inflation", icon: ShoppingCart },
] as const;
type ToolId = (typeof TOOLS)[number]["id"];

export function Playground() {
  const [tool, setTool] = useState<ToolId>("grow");
  return (
    <div className="mt-6">
      <div role="tablist" aria-label="Calculators" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tool === t.id}
            onClick={() => setTool(t.id)}
            className={`inline-flex min-w-0 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
              tool === t.id ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink-2 hover:bg-chip"
            }`}
          >
            <t.icon className="size-4 shrink-0" /> <span className="truncate">{t.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-4">
        {tool === "grow" && <Grow />}
        {tool === "budget" && <Budget />}
        {tool === "retire" && <Retirement />}
        {tool === "loan" && <Loan />}
        {tool === "card" && <Card />}
        {tool === "inflation" && <Inflation />}
      </div>
    </div>
  );
}

/* ── shared bits ── */

function Field({ label, value, onChange, prefix, suffix, step = 1, max }: { label: string; value: number; onChange: (n: number) => void; prefix?: string; suffix?: string; step?: number; max?: number }) {
  const id = useId();
  return (
    <label htmlFor={id} className="block">
      <span className="text-sm font-semibold">{label}</span>
      <span className="mt-1 flex items-center rounded-xl border border-line bg-paper px-3 focus-within:border-signal">
        {prefix && <span className="text-muted">{prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(Math.max(0, Math.min(max ?? Infinity, Number(e.target.value) || 0)))}
          className="w-full bg-transparent px-1.5 py-2.5 tabular-nums outline-none"
        />
        {suffix && <span className="text-sm text-muted">{suffix}</span>}
      </span>
    </label>
  );
}

function Panel({ title, intro, inputs, children }: { title: string; intro: string; inputs: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-ink-2">{intro}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">{inputs}</div>
      <div className="mt-6 border-t border-line pt-5">{children}</div>
    </section>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "up" | "down" }) {
  return (
    <div className="rounded-xl bg-chip p-3.5">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-0.5 font-serif text-2xl font-semibold tabular-nums ${tone === "up" ? "text-up" : tone === "down" ? "text-down" : ""}`}>{value}</p>
    </div>
  );
}

function Takeaway({ children }: { children: ReactNode }) {
  return <p className="mt-4 rounded-xl bg-signal-soft p-4 text-sm leading-relaxed">{children}</p>;
}

/* ── calculators ── */

function Grow() {
  const [start, setStart] = useState(500);
  const [monthly, setMonthly] = useState(50);
  const [rate, setRate] = useState(7);
  const [years, setYears] = useState(30);
  const y = Math.min(Math.round(years), 60);
  const path = growSavings(start, monthly, rate, y);
  const end = path.at(-1)!;
  const late = growSavings(start, monthly, rate, Math.max(0, y - 5)).at(-1)!;
  const peak = Math.max(...path.map((p) => p.balance), 1);
  const bars = path.filter((_, i) => y <= 30 || i % Math.ceil(y / 30) === 0 || i === path.length - 1);

  return (
    <Panel
      title="Compound interest"
      intro="When your savings earn interest, that interest earns interest too. The longer you leave it, the faster it grows."
      inputs={
        <>
          <Field label="Starting amount" prefix="$" value={start} onChange={setStart} step={50} />
          <Field label="Added each month" prefix="$" value={monthly} onChange={setMonthly} step={10} />
          <Field label="Yearly return" suffix="%" value={rate} onChange={setRate} step={0.5} max={30} />
          <Field label="Years" suffix="years" value={years} onChange={setYears} max={60} />
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={`After ${y} years`} value={money(end.balance)} tone="up" />
        <Stat label="You put in" value={money(end.contributed)} />
        <Stat label="Growth earned" value={money(end.balance - end.contributed)} tone="up" />
      </div>
      <div className="mt-5 flex h-40 items-end gap-[3px]" role="img" aria-label={`Balance grows from ${money(start)} to ${money(end.balance)}`}>
        {bars.map((p) => (
          <div key={p.year} className="flex h-full flex-1 flex-col justify-end" title={`Year ${p.year}: ${money(p.balance)}`}>
            <div className="rounded-t-sm bg-signal" style={{ height: `${((p.balance - p.contributed) / peak) * 100}%` }} />
            <div className="bg-ink-2/40" style={{ height: `${(p.contributed / peak) * 100}%` }} />
          </div>
        ))}
      </div>
      <p className="mt-2 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-ink-2/40" /> Money you put in</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-signal" /> Growth</span>
      </p>
      {y > 5 && (
        <Takeaway>
          <strong>Why starting early matters:</strong> if you waited 5 years to start, you&apos;d end up with {money(late.balance)}. That&apos;s{" "}
          {money(end.balance - late.balance)} less, just from the late start.
        </Takeaway>
      )}
    </Panel>
  );
}

const SPEND = [
  { key: "rent", label: "Rent / housing", kind: "needs" },
  { key: "food", label: "Groceries", kind: "needs" },
  { key: "transport", label: "Gas / transport", kind: "needs" },
  { key: "phone", label: "Phone & bills", kind: "needs" },
  { key: "fun", label: "Eating out & fun", kind: "wants" },
  { key: "subs", label: "Subscriptions & shopping", kind: "wants" },
] as const;

function Budget() {
  const [income, setIncome] = useState(1600);
  const [spend, setSpend] = useState<Record<string, number>>({ rent: 600, food: 250, transport: 120, phone: 60, fun: 150, subs: 80 });
  const goal = fiftyThirtyTwenty(income);
  const needs = SPEND.filter((s) => s.kind === "needs").reduce((n, s) => n + (spend[s.key] ?? 0), 0);
  const wants = SPEND.filter((s) => s.kind === "wants").reduce((n, s) => n + (spend[s.key] ?? 0), 0);
  const left = income - needs - wants;
  const rows = [
    { label: "Needs", actual: needs, target: goal.needs, pct: 50 },
    { label: "Wants", actual: wants, target: goal.wants, pct: 30 },
    { label: "Savings", actual: Math.max(0, left), target: goal.savings, pct: 20 },
  ];

  return (
    <Panel
      title="Monthly budget"
      intro="A common starting rule is 50/30/20: half your take-home pay for needs, 30% for wants, and 20% for savings."
      inputs={
        <>
          <div className="sm:col-span-2">
            <Field label="Take-home pay each month (after taxes)" prefix="$" value={income} onChange={setIncome} step={50} />
          </div>
          {SPEND.map((s) => (
            <Field key={s.key} label={s.label} prefix="$" value={spend[s.key]} onChange={(n) => setSpend({ ...spend, [s.key]: n })} step={10} />
          ))}
        </>
      }
    >
      <div className="space-y-4">
        {rows.map((r) => {
          const over = r.label !== "Savings" ? r.actual > r.target : r.actual < r.target;
          return (
            <div key={r.label}>
              <div className="flex justify-between text-sm">
                <span className="font-semibold">
                  {r.label} <span className="font-normal text-muted">(goal {r.pct}%: {money(r.target)})</span>
                </span>
                <span className={`tabular-nums font-semibold ${over ? "text-down" : "text-up"}`}>{money(r.actual)}</span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-chip">
                <div className={`h-full rounded-full ${over ? "bg-down" : "bg-signal"}`} style={{ width: `${Math.min(100, income ? (r.actual / income) * 100 : 0)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <Takeaway>
        {left < 0 ? (
          <>You&apos;re spending <strong>{money(-left)}</strong> more than you earn each month. Look at the wants first. They&apos;re usually the easiest to trim.</>
        ) : (
          <>You have <strong>{money(left)}</strong> left each month to save. Over a year, that&apos;s {money(left * 12)}.{left < goal.savings && " Try to work toward the 20% goal over time."}</>
        )}
      </Takeaway>
    </Panel>
  );
}

function Loan() {
  const [amount, setAmount] = useState(30000);
  const [rate, setRate] = useState(6.5);
  const [years, setYears] = useState(10);
  const [extra, setExtra] = useState(50);
  const months = Math.max(1, Math.round(years * 12));
  const pay = monthlyPayment(amount, rate, months);
  const base = payoff(amount, rate, pay);
  const faster = extra > 0 ? payoff(amount, rate, pay + extra) : null;

  return (
    <Panel
      title="Student loans"
      intro="Loans charge interest on what you still owe, so the total you pay back is more than you borrowed."
      inputs={
        <>
          <Field label="Amount borrowed" prefix="$" value={amount} onChange={setAmount} step={1000} />
          <Field label="Interest rate" suffix="% a year" value={rate} onChange={setRate} step={0.25} max={30} />
          <Field label="Years to repay" suffix="years" value={years} onChange={setYears} max={30} />
          <Field label="Extra paid each month" prefix="$" value={extra} onChange={setExtra} step={10} />
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Monthly payment" value={money(pay, true)} />
        <Stat label="Interest paid" value={money(base?.interest ?? 0)} tone="down" />
        <Stat label="Total paid back" value={money(base?.totalPaid ?? 0)} />
      </div>
      {faster && base && (
        <Takeaway>
          Paying <strong>{money(extra)} extra</strong> a month finishes the loan in {duration(faster.months)} instead of {duration(base.months)}, and saves you{" "}
          <strong>{money(base.interest - faster.interest)}</strong> in interest.
        </Takeaway>
      )}
    </Panel>
  );
}

function Card() {
  const [balance, setBalance] = useState(1500);
  const [apr, setApr] = useState(24);
  const [payment, setPayment] = useState(50);
  const result = payoff(balance, apr, payment);
  const minInterest = (balance * apr) / 100 / 12;
  const doubled = payoff(balance, apr, payment * 2);

  return (
    <Panel
      title="Credit card debt"
      intro="Credit cards often charge 20% or more a year. Paying only a little each month can keep you in debt for years."
      inputs={
        <>
          <Field label="Card balance" prefix="$" value={balance} onChange={setBalance} step={100} />
          <Field label="Interest rate (APR)" suffix="%" value={apr} onChange={setApr} step={1} max={40} />
          <div className="sm:col-span-2">
            <Field label="What you pay each month" prefix="$" value={payment} onChange={setPayment} step={10} />
          </div>
        </>
      }
    >
      {result ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Time to pay off" value={duration(result.months)} />
            <Stat label="Interest paid" value={money(result.interest)} tone="down" />
            <Stat label="Total paid" value={money(result.totalPaid)} />
          </div>
          {doubled && (
            <Takeaway>
              Paying <strong>{money(payment * 2)}</strong> a month instead clears it in {duration(doubled.months)} and saves{" "}
              <strong>{money(result.interest - doubled.interest)}</strong>. The best plan is to pay the full balance every month, so you pay no interest at all.
            </Takeaway>
          )}
        </>
      ) : (
        <Takeaway>
          At {money(payment)} a month, you&apos;d <strong>never</strong> pay this off. The card adds about {money(minInterest)} of interest each month, so your payment has to be
          more than that just to start shrinking the balance.
        </Takeaway>
      )}
    </Panel>
  );
}

const EXAMPLES = [
  { label: "Movie ticket", price: 12 },
  { label: "Gallon of gas", price: 3.2 },
  { label: "Year of in-state college tuition", price: 11000 },
];

function Inflation() {
  const [amount, setAmount] = useState(100);
  const [rate, setRate] = useState(3);
  const [years, setYears] = useState(10);
  const future = inflate(amount, rate, years);

  return (
    <Panel
      title="Inflation"
      intro="Inflation means prices go up over time, so the same dollar buys a little less each year."
      inputs={
        <>
          <Field label="Costs today" prefix="$" value={amount} onChange={setAmount} step={10} />
          <Field label="Yearly inflation" suffix="%" value={rate} onChange={setRate} step={0.5} max={20} />
          <div className="sm:col-span-2">
            <Field label="Years from now" suffix="years" value={years} onChange={setYears} max={60} />
          </div>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label={`Same thing in ${years} years`} value={money(future, true)} tone="down" />
        <Stat label={`What ${money(amount)} buys then (in today's money)`} value={money(amount / (future / amount), true)} />
      </div>
      <ul className="mt-4 divide-y divide-line text-sm">
        {EXAMPLES.map((e) => (
          <li key={e.label} className="flex justify-between py-2">
            <span>{e.label}</span>
            <span className="tabular-nums">
              {money(e.price, e.price < 100)} → <strong>{money(inflate(e.price, rate, years), e.price < 100)}</strong>
            </span>
          </li>
        ))}
      </ul>
      <Takeaway>
        This is why savings that earn <em>less</em> than inflation slowly lose buying power, and why the Fed tries to keep inflation near 2% a year.
      </Takeaway>
    </Panel>
  );
}

function Retirement() {
  const [age, setAge] = useState(35);
  const [retireAt, setRetireAt] = useState(67);
  const [saved, setSaved] = useState(40000);
  const [monthly, setMonthly] = useState(400);
  const [rate, setRate] = useState(6);
  const years = Math.max(0, Math.min(60, Math.round(retireAt - age)));
  const nest = growSavings(saved, monthly, rate, years).at(-1)!.balance;
  const more = growSavings(saved, monthly + 100, rate, years).at(-1)!.balance;
  const income = fourPercentMonthly(nest);
  const INFLATION = 3;

  return (
    <Panel
      title="Retirement savings"
      intro="See roughly what your retirement accounts, like a 401(k) or IRA, could grow to and how much monthly income that might support."
      inputs={
        <>
          <Field label="Your age now" value={age} onChange={setAge} max={90} />
          <Field label="Age you want to retire" value={retireAt} onChange={setRetireAt} max={90} />
          <Field label="Saved for retirement so far" prefix="$" value={saved} onChange={setSaved} step={1000} />
          <Field label="Added each month (with any employer match)" prefix="$" value={monthly} onChange={setMonthly} step={25} />
          <div className="sm:col-span-2">
            <Field label="Yearly return" suffix="%" value={rate} onChange={setRate} step={0.5} max={15} />
          </div>
        </>
      }
    >
      {years === 0 ? (
        <Takeaway>Set a retirement age later than your age now to see a projection.</Takeaway>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label={`Saved by age ${retireAt}`} value={money(nest)} tone="up" />
            <Stat label="Monthly income (4% rule)" value={money(income)} />
            <Stat label="That income in today's dollars" value={money(inTodaysDollars(income, INFLATION, years))} />
          </div>
          <Takeaway>
            Adding just <strong>$100 more a month</strong> would give you about <strong>{money(more - nest)}</strong> more by {retireAt}.{" "}
            The &ldquo;4% rule&rdquo; is a common rule of thumb: taking out 4% of your savings in the first year has historically lasted about 30 years. Prices
            rise in the meantime, so the last figure assumes {INFLATION}% inflation a year. Social Security or a pension would come on top of this.
          </Takeaway>
        </>
      )}
    </Panel>
  );
}
