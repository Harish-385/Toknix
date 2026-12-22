import { chartTooltip, money } from "../components/ui/chart";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Code2,
  Coins,
  Download,
  Folder,
  FolderKanban,
  Layers,
  PieChart as PieIcon,
  Search,
  TrendingUp,
} from "lucide-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { ProviderLogo } from "../components/ProviderLogo";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Input, Select } from "../components/ui/Input";
import { Sparkline } from "../components/ui/Sparkline";

import { SpendingChart, type DateRange, type ChartMetric } from "../components/SpendingChart";
type BillingSource = "Provider-reported" | "Estimated";
type SortKey = "name" | "requests" | "inputTokens" | "outputTokens" | "cost";

interface ProjectRow {
  id: string;
  name: string;
  provider: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  billingSource: BillingSource;
  trend: number[];
}

const PROVIDER_BREAKDOWN = [
  { name: "OpenAI", pct: 48, cost: 23.34, color: "#C4F765" },
  { name: "Anthropic", pct: 28, cost: 13.61, color: "#B8C39E" },
  { name: "Google", pct: 17, cost: 8.27, color: "#888D90" },
  { name: "Groq", pct: 7, cost: 3.4, color: "#56595E" },
];

export const PROJECT_ROWS: ProjectRow[] = [
  {
    id: "p1",
    name: "PlacementAssist",
    provider: "OpenAI",
    requests: 12450,
    inputTokens: 6240000,
    outputTokens: 1950000,
    cost: 21.4,
    billingSource: "Provider-reported",
    trend: [12, 16, 14, 19, 22, 20, 25],
  },
  {
    id: "p2",
    name: "StudyMate AI",
    provider: "Anthropic",
    requests: 8240,
    inputTokens: 4120000,
    outputTokens: 1080000,
    cost: 15.82,
    billingSource: "Provider-reported",
    trend: [10, 11, 13, 12, 15, 16, 18],
  },
  {
    id: "p3",
    name: "Research Agent",
    provider: "Google",
    requests: 3021,
    inputTokens: 1260000,
    outputTokens: 580000,
    cost: 8.2,
    billingSource: "Estimated",
    trend: [4, 6, 5, 8, 7, 9, 10],
  },
  {
    id: "p4",
    name: "DataSynth",
    provider: "Groq",
    requests: 1180,
    inputTokens: 420000,
    outputTokens: 210000,
    cost: 3.2,
    billingSource: "Estimated",
    trend: [2, 3, 2, 4, 3, 3, 4],
  },
];

const RANGE_MULTIPLIER: Record<DateRange, number> = {
  "7": 0.28,
  "30": 1,
  "90": 2.9,
};

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function OverviewPage({ initialSearch = "" }: { initialSearch?: string }) {
  const [dateRange, setDateRange] = useState<DateRange>("30");
  const [metric, setMetric] = useState<ChartMetric>("cost");
  const [providerMode, setProviderMode] = useState<"cost" | "share">("share");
  const [search, setSearch] = useState(initialSearch);
  const [providerFilter, setProviderFilter] = useState("All");
  const [billingFilter, setBillingFilter] = useState<"All" | BillingSource>("All");
  const [sortKey, setSortKey] = useState<SortKey>("cost");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 4;

  const mult = RANGE_MULTIPLIER[dateRange];

  const effectiveQuery = search.trim().toLowerCase();

  const filteredProjects = useMemo(() => {
    const scaled = PROJECT_ROWS.map((row) => ({
      ...row,
      requests: Math.round(row.requests * mult),
      inputTokens: Math.round(row.inputTokens * mult),
      outputTokens: Math.round(row.outputTokens * mult),
      cost: Number((row.cost * mult).toFixed(2)),
    }));

    return scaled
      .filter((r) => {
        if (providerFilter !== "All" && r.provider !== providerFilter) return false;
        if (billingFilter !== "All" && r.billingSource !== billingFilter) return false;
        if (
          effectiveQuery &&
          !r.name.toLowerCase().includes(effectiveQuery) &&
          !r.provider.toLowerCase().includes(effectiveQuery)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (typeof av === "string" && typeof bv === "string") {
          return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
        }
        return sortDir === "asc"
          ? Number(av) - Number(bv)
          : Number(bv) - Number(av);
      });
  }, [mult, providerFilter, billingFilter, effectiveQuery, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedProjects = filteredProjects.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const usageSplit = useMemo(() => {
    const input = Math.round(9_760_000 * mult);
    const output = Math.round(3_080_000 * mult);
    const total = input + output || 1;
    const inPct = Math.round((input / total) * 100);
    const outPct = 100 - inPct;
    return { input, output, inPct, outPct };
  }, [mult]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const exportCsv = () => {
    const headers = [
      "Project",
      "Provider",
      "Billing Source",
      "Requests",
      "Input Tokens",
      "Output Tokens",
      "Total Cost (USD)",
    ];
    const lines = filteredProjects.map((r) =>
      [
        r.name,
        r.provider,
        r.billingSource,
        r.requests,
        r.inputTokens,
        r.outputTokens,
        r.cost.toFixed(2),
      ].join(",")
    );
    const blob = new Blob([[headers.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `toknix-overview-${dateRange}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedProvider = PROVIDER_BREAKDOWN.find(p => p.name === providerFilter);
  const toggleProvider = (name: string) => {
    setProviderFilter(current => current === name ? "All" : name);
    setPage(1);
  };

  const totalSpend = Number((48.62 * mult).toFixed(2));

  const kpis = [
    {
      label: "Total spending",
      value: `$${totalSpend.toFixed(2)}`,
      delta: "+12.4%",
      sub: "vs prior period",
      icon: Coins,
    },
    {
      label: "Tokens consumed",
      value: formatCompact(Math.round(12_840_000 * mult)),
      delta: "+18.7%",
      sub: "vs prior period",
      icon: Layers,
    },
    {
      label: "API requests",
      value: Math.round(24_891 * mult).toLocaleString(),
      delta: "+9.3%",
      sub: "vs prior period",
      icon: Code2,
    },
    {
      label: "Active projects",
      value: "04",
      delta: null,
      sub: "4 providers active",
      icon: Folder,
    },
  ];

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 text-[#959DA9]" />;
    return sortDir === "asc" ? (
      <ArrowUp className="h-3 w-3 text-[#C4F765]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#C4F765]" />
    );
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] font-semibold tracking-tight text-[#F4F5F6]">
              Overview
            </h1>
            <Badge variant="muted">Sample data</Badge>
          </div>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Track AI spending and usage across projects and providers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative inline-flex items-center">
            <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#9CA3AF]" />
            <Select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRange)}
              aria-label="Date range"
              className="w-36 h-9 pl-8 text-xs bg-[#17191C]"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </Select>
          </div>

          <Button size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      <section aria-label="Usage summary" className="tx-summary">
        {kpis.map(({ label, value, icon: Icon, delta, sub }) => (
          <div key={label}>
            <div className="flex flex-col items-start gap-3 text-[13px] font-medium text-[#BCC3CD]">
              <Icon size={19} strokeWidth={1.8} className="text-[#C4F765]" />{label}
            </div>
            <div className="my-1.5 flex items-center justify-between gap-2">
              <strong className="font-mono text-2xl font-semibold tracking-tight tabular-nums">{value}</strong>
            </div>
            <p className="text-xs text-[#A5ADB9]">
              {delta && <span className="mr-1.5 font-medium text-[#C4F765]">{delta}</span>}
              {sub}
            </p>
          </div>
        ))}
      </section>

      <div className="tx-chart-grid">
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-start gap-2.5">
              <TrendingUp className="mt-0.5 h-4 w-4 text-[#C4F765]" />
              <div>
                <CardTitle>{metric === "cost" ? "API spending trend" : metric === "tokens" ? "Token usage" : "API requests"}</CardTitle>
                <p className="mt-0.5 text-xs text-[#959DA9]">
                  {dateRange === "90" ? "Weekly" : "Daily"} {metric} over the last {dateRange} days
                </p>
              </div>
            </div>
            <div className="inline-flex rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-0.5">
              {(["cost", "tokens", "requests"] as ChartMetric[]).map((m) => (
                <button
                  key={m}
                  aria-pressed={metric === m}
                  onClick={() => setMetric(m)}
                  className={`rounded px-2.5 py-1 text-xs capitalize transition-colors ${
                    metric === m
                      ? "bg-[#C4F765] font-semibold text-[#0C0D0F]"
                      : "text-[#9CA3AF] hover:text-[#F4F5F6]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <SpendingChart metric={metric} range={dateRange} />
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#C4F765]" />
              Spending by provider
            </CardTitle>
            <Select
              value={providerMode}
              onChange={(e) =>
                setProviderMode(e.target.value as "cost" | "share")
              }
              aria-label="Provider display mode"
              className="w-24 py-1 text-xs"
            >
              <option value="cost">By cost</option>
              <option value="share">By share</option>
            </Select>
          </CardHeader>
          <CardContent className="tx-provider flex items-center gap-3">
            {/* Donut Chart */}
            <div className="relative h-40 w-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={PROVIDER_BREAKDOWN}
                    onClick={(_, index) => toggleProvider(PROVIDER_BREAKDOWN[index].name)}
                    className="cursor-pointer"
                    dataKey="pct"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={49}
                    isAnimationActive={false}
                    startAngle={90}
                    endAngle={-270}
                    outerRadius={76}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {PROVIDER_BREAKDOWN.map((p) => (
                      <Cell key={p.name} fill={p.color} opacity={providerFilter === "All" || providerFilter === p.name ? 1 : 0.28} />
                    ))}
                  </Pie>
                  <Tooltip {...chartTooltip}
                    formatter={(val, name) => {
                      const row = PROVIDER_BREAKDOWN.find(p => p.name === name);
                      return [row && providerMode === "cost" ? money(Number((row.cost * mult).toFixed(2))) : `${val}%`, name];
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-base font-semibold tabular-nums text-[#F4F5F6]">
                  {providerMode === "cost"
                    ? `$${(selectedProvider ? selectedProvider.cost * mult : totalSpend).toFixed(2)}`
                    : `${selectedProvider?.pct ?? 100}%`}
                </span>
                <span className="text-[11px] text-[#959DA9]">{selectedProvider?.name ?? "Total spend"}</span>
              </div>
            </div>

            {/* Provider List (Click to cross-filter) */}
            <div className="w-full min-w-0 flex-1">
              {PROVIDER_BREAKDOWN.map((p) => {
                const active = providerFilter === p.name;
                return (
                  <button
                    key={p.name}
                    aria-pressed={active}
                    title={"Filter projects by " + p.name}
                    type="button"
                    onClick={() => toggleProvider(p.name)}
                    className={`flex w-full items-center justify-between rounded-md border px-2 py-2 text-[13px] transition-colors ${
                      active
                        ? "border-[#C4F765]/50 bg-[#1E2024]"
                        : "border-transparent hover:bg-[#1E2024]/70"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 text-[#F4F5F6]">
                      <span className="size-2 rounded-full" style={{ backgroundColor: p.color }} />
                      <span>{p.name}</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {providerMode === "cost" ? `$${(p.cost * mult).toFixed(2)}` : `${p.pct}%`}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Project Expenditure Table + Usage Breakdown */}
      <div className="tx-chart-grid tx-project-grid">
        <Card id="projects" className="min-w-0">
          <CardHeader className="flex-wrap">
            <div className="flex items-start gap-2.5">
              <FolderKanban className="mt-0.5 h-4 w-4 text-[#C4F765]" />
              <div>
                <CardTitle>Project expenditure</CardTitle>
                <p className="mt-0.5 text-xs text-[#959DA9]">
                  {providerFilter === "All" ? "Cost and usage by project" : <button className="text-[#C4F765]" onClick={() => setProviderFilter("All")}>{providerFilter} &times; Clear filter</button>}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-40">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#959DA9]" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter projects"
                  placeholder="Filter projects..."
                  className="py-1 pl-8 text-xs"
                />
              </div>
              <Select
                value={billingFilter}
                onChange={(e) => {
                  setBillingFilter(e.target.value as "All" | BillingSource);
                  setPage(1);
                }}
                aria-label="Filter by billing source"
                className="w-36 py-1 text-xs"
              >
                <option value="All">All billing</option>
                <option value="Provider-reported">Provider-reported</option>
                <option value="Estimated">Estimated</option>
              </Select>
            </div>
          </CardHeader>

          {pagedProjects.length === 0 ? (
            <CardContent>
              <EmptyState
                title="No matching projects"
                description="Try clearing your search filter or selecting a different provider."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSearch("");
                      setProviderFilter("All");
                      setBillingFilter("All");
                    }}
                  >
                    Reset filters
                  </Button>
                }
              />
            </CardContent>
          ) : (
            <>
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Project usage table">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">
                        <button
                          onClick={() => toggleSort("name")}
                          className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                        >
                          Project <SortIcon col="name" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5 font-medium">Provider</th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        <button
                          onClick={() => toggleSort("requests")}
                          className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                        >
                          Requests <SortIcon col="requests" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        <button
                          onClick={() => toggleSort("inputTokens")}
                          className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                        >
                          Input tokens <SortIcon col="inputTokens" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        <button
                          onClick={() => toggleSort("outputTokens")}
                          className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                        >
                          Output tokens <SortIcon col="outputTokens" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        <button
                          onClick={() => toggleSort("cost")}
                          className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                        >
                          Total cost <SortIcon col="cost" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">Trend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2E33]">
                    {pagedProjects.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-[#1E2024]/60"
                      >
                        <td className="px-4 py-3 font-medium text-[#F4F5F6]">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#C4F765]/25 bg-[#C4F765]/10 text-[#C4F765]">
                              <Layers className="h-3 w-3" />
                            </span>
                            <div>
                              <span>{row.name}</span>
                              <span className="ml-2 text-[10px] font-normal text-[#959DA9]">
                                {row.billingSource === "Estimated" ? "(Est.)" : ""}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-2 text-[#9CA3AF]">
                            <ProviderLogo provider={row.provider} size="sm" />
                            {row.provider}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#F4F5F6]">
                          {row.requests.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                          {formatCompact(row.inputTokens)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                          {formatCompact(row.outputTokens)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#C4F765]">
                          ${row.cost.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <Sparkline data={row.trend} width={58} height={20} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#2B2E33] px-4 py-2 text-xs text-[#9CA3AF]">
                  <span>
                    Page {currentPage} of {totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </Card>

        {/* Usage Breakdown (Input vs Output Tokens) */}
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-start gap-2.5">
              <PieIcon className="mt-0.5 h-4 w-4 text-[#C4F765]" />
              <div>
                <CardTitle>Usage breakdown</CardTitle>
                <p className="mt-0.5 text-xs text-[#959DA9]">
                  Token consumption (input vs. output)
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Segmented Horizontal Stacked Bar */}
            <div className="flex h-5 w-full overflow-hidden rounded-md border border-[#2B2E33] bg-[#1E2024]">
              <div
                className="tx-bar h-full bg-[#C4F765]"
                style={{ width: `${usageSplit.inPct}%` }}
                title={`Input tokens: ${usageSplit.inPct}%`}
              />
              <div
                className="tx-bar h-full bg-[#B8C39E]"
                style={{ width: `${usageSplit.outPct}%` }}
                title={`Output tokens: ${usageSplit.outPct}%`}
              />
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[#F4F5F6]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#C4F765]" />
                  Input tokens
                </span>
                <span className="font-mono tabular-nums">
                  <span className="text-[#9CA3AF]">{usageSplit.inPct}%</span>
                  <span className="ml-4 font-medium text-[#F4F5F6]">
                    {formatCompact(usageSplit.input)}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[#F4F5F6]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#B8C39E]" />
                  Output tokens
                </span>
                <span className="font-mono tabular-nums">
                  <span className="text-[#9CA3AF]">{usageSplit.outPct}%</span>
                  <span className="ml-4 font-medium text-[#F4F5F6]">
                    {formatCompact(usageSplit.output)}
                  </span>
                </span>
              </div>
            </div>

            <div className="rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 text-[11px] text-[#959DA9]">
              Provider-reported rows reflect reconciled invoice totals; estimated rows use the versioned pricing registry.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
