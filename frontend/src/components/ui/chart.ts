const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 4 });

export const formatCount = (value: number) => compact.format(value);
export const money = (value: number) => currency.format(value);
export const moneyTick = (value: number) => value >= 1000 ? "$" + formatCount(value) : money(value);

export const chartGrid = { stroke: "#303339", strokeDasharray: "3 4", vertical: false };
export const chartMargin = { top: 12, right: 27, left: 0, bottom: 4 };
const axis = { stroke: "#ADB5C0", fontSize: 11, tickLine: false, tickMargin: 8 };
export const xAxis = { ...axis, minTickGap: 16, axisLine: { stroke: "#34383f" } };
export const yAxis = { ...axis, width: 72, axisLine: false };
export const chartTooltip = {
  isAnimationActive: false,
  cursor: { stroke: "#858F9B", strokeDasharray: "3 3" },
  contentStyle: {
    backgroundColor: "#101214",
    border: "1px solid #3C4148",
    borderRadius: 9,
    padding: "9px 12px",
    fontSize: 12,
    color: "#F4F5F6",
    fontVariantNumeric: "tabular-nums" as const,
  },
  labelStyle: { color: "#B3BBC7", marginBottom: 3 },
  itemStyle: { color: "#F4F5F6", padding: 0 },
};
export const barTooltip = { ...chartTooltip, cursor: { fill: "#FFFFFF08", stroke: "none" } };
