export type Gauge = { symbol: string; label: string; what: string; price: number; changePct: number };

/** Plain-English "forecast" for the market, shared by server and client. */
export type Weather = { kind: "sunny" | "partly" | "cloudy" | "rain" | "storm"; title: string; line: string };

/** Turn the S&P 500's daily move into a plain-English "forecast". */
export function marketWeather(changePct: number): Weather {
  const pct = `${Math.abs(changePct).toFixed(1)}%`;
  if (changePct >= 1) return { kind: "sunny", title: "Sunny", line: `Big day for stocks: the S&P 500 is up ${pct}.` };
  if (changePct >= 0.25) return { kind: "partly", title: "Mostly sunny", line: `Stocks are having a good day, up ${pct}.` };
  if (changePct > -0.25) return { kind: "cloudy", title: "Calm", line: `A quiet day. Stocks have barely moved (${changePct >= 0 ? "+" : "−"}${pct}).` };
  if (changePct > -1) return { kind: "rain", title: "Light showers", line: `Stocks are slipping a little, down ${pct}.` };
  return { kind: "storm", title: "Stormy", line: `A rough day: the S&P 500 is down ${pct}. Drops like this are a normal part of how markets move.` };
}
