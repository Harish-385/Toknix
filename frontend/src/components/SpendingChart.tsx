import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { chartGrid, chartMargin, chartTooltip, formatCount, money, xAxis, yAxis } from "./ui/chart";

export type DateRange = "7" | "30" | "90";
export type ChartMetric = "cost" | "tokens" | "requests";

const SERIES_BY_RANGE: Record<
  DateRange,
  { day: string; cost: number; tokens: number; requests: number }[]
> = {
  "7": [
    { day: "Jan 24", cost: 1.42, tokens: 380000, requests: 720 },
    { day: "Jan 25", cost: 1.78, tokens: 460000, requests: 890 },
    { day: "Jan 26", cost: 1.54, tokens: 410000, requests: 810 },
    { day: "Jan 27", cost: 2.18, tokens: 560000, requests: 1090 },
    { day: "Jan 28", cost: 2.45, tokens: 630000, requests: 1240 },
    { day: "Jan 29", cost: 1.92, tokens: 490000, requests: 940 },
    { day: "Jan 30", cost: 2.64, tokens: 680000, requests: 1320 },
  ],
  "30": [
    { day: "Jan 1", cost: 0.95, tokens: 290000, requests: 540 },
    { day: "Jan 4", cost: 1.42, tokens: 390000, requests: 710 },
    { day: "Jan 7", cost: 1.75, tokens: 470000, requests: 880 },
    { day: "Jan 10", cost: 1.28, tokens: 360000, requests: 690 },
    { day: "Jan 13", cost: 2.08, tokens: 550000, requests: 1050 },
    { day: "Jan 16", cost: 2.48, tokens: 690000, requests: 1310 },
    { day: "Jan 19", cost: 2.02, tokens: 540000, requests: 1020 },
    { day: "Jan 22", cost: 2.95, tokens: 810000, requests: 1540 },
    { day: "Jan 25", cost: 2.74, tokens: 740000, requests: 1410 },
    { day: "Jan 28", cost: 3.32, tokens: 920000, requests: 1750 },
    { day: "Jan 30", cost: 3.76, tokens: 980000, requests: 1890 },
  ],
  "90": [
    { day: "W1", cost: 8.4, tokens: 2100000, requests: 4120 },
    { day: "W3", cost: 10.2, tokens: 2640000, requests: 5180 },
    { day: "W5", cost: 9.8, tokens: 2510000, requests: 4920 },
    { day: "W7", cost: 12.6, tokens: 3320000, requests: 6450 },
    { day: "W9", cost: 14.1, tokens: 3740000, requests: 7210 },
    { day: "W11", cost: 15.8, tokens: 4180000, requests: 8040 },
    { day: "W13", cost: 17.4, tokens: 4620000, requests: 8890 },
  ],
};

export function SpendingChart({ metric, range }: { metric: ChartMetric; range: DateRange }) {
  return (
    <div className="tx-trend h-[265px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={SERIES_BY_RANGE[range]} margin={chartMargin}
          aria-label={`${metric} over ${range} days`}>
          <CartesianGrid {...chartGrid} />
          <XAxis {...xAxis} dataKey="day" />
          <YAxis {...yAxis} width={54} tickFormatter={metric === "cost" ? money : formatCount} />
          <Tooltip {...chartTooltip} formatter={value => [
            metric === "cost" ? money(Number(value)) : Number(value).toLocaleString(),
            { cost: "Spend", tokens: "Tokens", requests: "Requests" }[metric],
          ]} />
          <Area type="linear" dataKey={metric} stroke="#C4F765" strokeWidth={2.2}
            fill="#C4F765" fillOpacity={0.08} isAnimationActive={false}
            dot={{ r: 3, fill: "#C4F765", strokeWidth: 0 }}
            activeDot={{ r: 5, fill: "#C4F765", stroke: "#0C0D0F", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
