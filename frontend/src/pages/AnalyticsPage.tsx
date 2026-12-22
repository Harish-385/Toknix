import { barTooltip, chartGrid, chartMargin, chartTooltip, formatCount, money, moneyTick, xAxis, yAxis } from "../components/ui/chart";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Download,
  Layers,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ProviderLogo } from "../components/ProviderLogo";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { EmptyState, LoadingState } from "../components/ui/EmptyState";
import { Input, Select } from "../components/ui/Input";

type EnvFilter = "All" | "production" | "development";
type DateRange = "7" | "30" | "90";

interface RequestLog {
  id: string;
  timestamp: string;
  date: string;
  project: string;
  provider: string;
  model: string;
  env: "production" | "development";
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  billingType: "Estimated" | "Verified billing";
  latencyMs: number;
  status: "200 OK" | "429 Rate Limit" | "500 Error";
}

const REQUEST_LOGS: RequestLog[] = [
  { id: "req_91a01", timestamp: "2026-12-14 22:41:12", date: "Dec 14", project: "PlacementAssist", provider: "OpenAI", model: "gpt-4o", env: "production", inputTokens: 2840, outputTokens: 610, costUsd: 0.0132, billingType: "Verified billing", latencyMs: 1180, status: "200 OK" },
  { id: "req_91a02", timestamp: "2026-12-14 22:18:04", date: "Dec 14", project: "StudyMate AI", provider: "Anthropic", model: "claude-3-7-sonnet", env: "production", inputTokens: 4120, outputTokens: 980, costUsd: 0.0271, billingType: "Verified billing", latencyMs: 1640, status: "200 OK" },
  { id: "req_91a03", timestamp: "2026-12-14 21:55:39", date: "Dec 14", project: "Research Agent", provider: "Google", model: "gemini-2.5-pro", env: "production", inputTokens: 6400, outputTokens: 1120, costUsd: 0.0192, billingType: "Estimated", latencyMs: 1920, status: "200 OK" },
  { id: "req_91a04", timestamp: "2026-12-14 20:10:21", date: "Dec 14", project: "Development", provider: "Groq", model: "llama-3.3-70b-versatile", env: "development", inputTokens: 1450, outputTokens: 420, costUsd: 0.0012, billingType: "Estimated", latencyMs: 410, status: "200 OK" },
  { id: "req_91a05", timestamp: "2026-12-13 18:44:50", date: "Dec 13", project: "PlacementAssist", provider: "OpenAI", model: "gpt-4o-mini", env: "production", inputTokens: 1900, outputTokens: 540, costUsd: 0.0006, billingType: "Verified billing", latencyMs: 680, status: "200 OK" },
  { id: "req_91a06", timestamp: "2026-12-13 16:22:11", date: "Dec 13", project: "StudyMate AI", provider: "Anthropic", model: "claude-3-5-haiku", env: "production", inputTokens: 2100, outputTokens: 0, costUsd: 0.0017, billingType: "Estimated", latencyMs: 2890, status: "429 Rate Limit" },
  { id: "req_91a07", timestamp: "2026-12-12 14:09:03", date: "Dec 12", project: "Research Agent", provider: "DeepSeek", model: "deepseek-chat", env: "development", inputTokens: 5200, outputTokens: 1380, costUsd: 0.0029, billingType: "Estimated", latencyMs: 1410, status: "200 OK" },
  { id: "req_91a08", timestamp: "2026-12-12 11:32:45", date: "Dec 12", project: "PlacementAssist", provider: "OpenAI", model: "gpt-4o", env: "production", inputTokens: 3100, outputTokens: 820, costUsd: 0.0159, billingType: "Verified billing", latencyMs: 1320, status: "200 OK" },
  { id: "req_91a09", timestamp: "2026-12-11 09:15:18", date: "Dec 11", project: "Development", provider: "Groq", model: "llama-3.1-8b-instant", env: "development", inputTokens: 980, outputTokens: 0, costUsd: 0.0001, billingType: "Estimated", latencyMs: 3150, status: "500 Error" },
  { id: "req_91a10", timestamp: "2026-12-10 19:50:00", date: "Dec 10", project: "StudyMate AI", provider: "Anthropic", model: "claude-3-7-sonnet", env: "production", inputTokens: 3400, outputTokens: 760, costUsd: 0.0216, billingType: "Verified billing", latencyMs: 1510, status: "200 OK" },
  { id: "req_91a11", timestamp: "2026-12-09 15:28:19", date: "Dec 09", project: "Research Agent", provider: "Google", model: "gemini-2.5-flash", env: "production", inputTokens: 4800, outputTokens: 940, costUsd: 0.0013, billingType: "Estimated", latencyMs: 740, status: "200 OK" },
  { id: "req_91a12", timestamp: "2026-12-08 10:04:33", date: "Dec 08", project: "PlacementAssist", provider: "OpenAI", model: "gpt-4o", env: "production", inputTokens: 2650, outputTokens: 710, costUsd: 0.0137, billingType: "Verified billing", latencyMs: 1210, status: "200 OK" },
];

export function AnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRange>("30");
  const [projectFilter, setProjectFilter] = useState("All");
  const [providerFilter, setProviderFilter] = useState("All");
  const [modelFilter, setModelFilter] = useState("All");
  const [envFilter, setEnvFilter] = useState<EnvFilter>("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedLog, setSelectedLog] = useState<RequestLog | null>(null);
  const pageSize = 5;

  const projects = useMemo(
    () => ["All", ...Array.from(new Set(REQUEST_LOGS.map((r) => r.project)))],
    []
  );
  const providers = useMemo(
    () => ["All", ...Array.from(new Set(REQUEST_LOGS.map((r) => r.provider)))],
    []
  );
  const models = useMemo(
    () => ["All", ...Array.from(new Set(REQUEST_LOGS.map((r) => r.model)))],
    []
  );

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const limitRows = dateRange === "7" ? REQUEST_LOGS.slice(0, 9) : REQUEST_LOGS;
    return limitRows.filter((r) => {
      if (projectFilter !== "All" && r.project !== projectFilter) return false;
      if (providerFilter !== "All" && r.provider !== providerFilter) return false;
      if (modelFilter !== "All" && r.model !== modelFilter) return false;
      if (envFilter !== "All" && r.env !== envFilter) return false;
      if (statusFilter !== "All" && r.status !== statusFilter) return false;
      if (
        q &&
        !r.id.toLowerCase().includes(q) &&
        !r.model.toLowerCase().includes(q) &&
        !r.project.toLowerCase().includes(q) &&
        !r.provider.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dateRange, projectFilter, providerFilter, modelFilter, envFilter, statusFilter, search]);

  const metrics = useMemo(() => {
    const count = filteredLogs.length;
    if (count === 0) {
      return {
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
        cost: 0,
        avgLatency: 0,
        p95Latency: 0,
        errorRate: 0,
      };
    }
    const inputTokens = filteredLogs.reduce((s, r) => s + r.inputTokens, 0);
    const outputTokens = filteredLogs.reduce((s, r) => s + r.outputTokens, 0);
    const cost = filteredLogs.reduce((s, r) => s + r.costUsd, 0);
    const latencies = filteredLogs.map((r) => r.latencyMs).sort((a, b) => a - b);
    const avgLatency = Math.round(latencies.reduce((s, l) => s + l, 0) / count);
    const p95Idx = Math.min(count - 1, Math.floor(count * 0.95));
    const p95Latency = latencies[p95Idx];
    const errors = filteredLogs.filter((r) => r.status !== "200 OK").length;
    const errorRate = (errors / count) * 100;
    return { requests: count, inputTokens, outputTokens, cost, avgLatency, p95Latency, errorRate };
  }, [filteredLogs]);

  const dailySeries = useMemo(() => {
    const byDate = new Map<
      string,
      { date: string; input: number; output: number; cost: number; requests: number; errors: number }
    >();
    [...filteredLogs].reverse().forEach((r) => {
      const curr = byDate.get(r.date) ?? {
        date: r.date,
        input: 0,
        output: 0,
        cost: 0,
        requests: 0,
        errors: 0,
      };
      curr.input += r.inputTokens;
      curr.output += r.outputTokens;
      curr.cost = Number((curr.cost + r.costUsd).toFixed(4));
      curr.requests += 1;
      if (r.status !== "200 OK") curr.errors += 1;
      byDate.set(r.date, curr);
    });
    return Array.from(byDate.values());
  }, [filteredLogs]);

  const providerDist = useMemo(() => {
    const map = new Map<string, number>();
    filteredLogs.forEach((r) => {
      map.set(r.provider, (map.get(r.provider) ?? 0) + r.costUsd);
    });
    return Array.from(map.entries())
      .map(([name, cost]) => ({ name, cost: Number(cost.toFixed(4)) }))
      .sort((a, b) => b.cost - a.cost);
  }, [filteredLogs]);

  const modelDist = useMemo(() => {
    const map = new Map<string, number>();
    filteredLogs.forEach((r) => {
      map.set(r.model, (map.get(r.model) ?? 0) + r.inputTokens + r.outputTokens);
    });
    return Array.from(map.entries())
      .map(([model, tokens]) => ({ model, tokens }))
      .sort((a, b) => b.tokens - a.tokens)
      .slice(0, 5);
  }, [filteredLogs]);

  const topProjects = useMemo(() => {
    const map = new Map<string, number>();
    filteredLogs.forEach((r) => {
      map.set(r.project, (map.get(r.project) ?? 0) + r.costUsd);
    });
    const maxCost = Math.max(0.0001, ...map.values());
    return Array.from(map.entries())
      .map(([project, cost]) => ({
        project,
        cost: Number(cost.toFixed(4)),
        pct: Math.round((cost / maxCost) * 100),
      }))
      .sort((a, b) => b.cost - a.cost);
  }, [filteredLogs]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedLogs = filteredLogs.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 350);
  };

  const exportCsv = () => {
    const headers = [
      "ID",
      "Timestamp",
      "Env",
      "Project",
      "Provider",
      "Model",
      "Input Tokens",
      "Output Tokens",
      "Est Cost USD",
      "Billing",
      "Latency ms",
      "Status",
    ];
    const lines = filteredLogs.map((r) =>
      [
        r.id,
        r.timestamp,
        r.env,
        r.project,
        r.provider,
        r.model,
        r.inputTokens,
        r.outputTokens,
        r.costUsd.toFixed(4),
        r.billingType,
        r.latencyMs,
        r.status,
      ].join(",")
    );
    const blob = new Blob([[headers.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `toknix-analytics-${dateRange}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
              Usage Analytics
            </h1>
            <Badge variant="muted">Illustrative Telemetry</Badge>
            <Badge variant="success">
              <ShieldCheck className="h-3 w-3" />
              Raw prompts excluded
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Observed token usage, estimated vs verified billing, latency percentiles, and request logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#2B2E33] bg-[#17191C] p-0.5">
            {(["7", "30", "90"] as DateRange[]).map((r) => (
              <button
                key={r}
                onClick={() => {
                  setDateRange(r);
                  setPage(1);
                }}
                className={`rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                  dateRange === r
                    ? "bg-[#1E2024] text-[#C4F765]"
                    : "text-[#9CA3AF] hover:text-[#F4F5F6]"
                }`}
              >
                {r}d
              </button>
            ))}
          </div>

          <Button variant="secondary" size="sm" onClick={handleRefresh}>
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Select
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Project filter"
            className="text-xs"
          >
            {projects.map((p) => (
              <option key={p} value={p}>
                Project: {p}
              </option>
            ))}
          </Select>

          <Select
            value={providerFilter}
            onChange={(e) => {
              setProviderFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Provider filter"
            className="text-xs"
          >
            {providers.map((p) => (
              <option key={p} value={p}>
                Provider: {p}
              </option>
            ))}
          </Select>

          <Select
            value={modelFilter}
            onChange={(e) => {
              setModelFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Model filter"
            className="text-xs"
          >
            {models.map((m) => (
              <option key={m} value={m}>
                Model: {m}
              </option>
            ))}
          </Select>

          <Select
            value={envFilter}
            onChange={(e) => {
              setEnvFilter(e.target.value as EnvFilter);
              setPage(1);
            }}
            aria-label="Environment filter"
            className="text-xs"
          >
            <option value="All">Env: All</option>
            <option value="production">Env: production</option>
            <option value="development">Env: development</option>
          </Select>

          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Status filter"
            className="text-xs"
          >
            <option value="All">Status: All</option>
            <option value="200 OK">200 OK</option>
            <option value="429 Rate Limit">429 Rate Limit</option>
            <option value="500 Error">500 Error</option>
          </Select>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setProjectFilter("All");
              setProviderFilter("All");
              setModelFilter("All");
              setEnvFilter("All");
              setStatusFilter("All");
              setSearch("");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        </CardContent>
      </Card>

      {refreshing ? (
        <LoadingState label="Refreshing telemetry metrics..." />
      ) : filteredLogs.length === 0 ? (
        <EmptyState
          title="No telemetry events match filters"
          description="Adjust your project, provider, model, or environment filters to inspect collected metrics."
        />
      ) : (
        <>
          {/* 7 Key Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            {[
              { label: "Requests", value: metrics.requests.toLocaleString(), icon: Activity },
              { label: "Input tokens", value: metrics.inputTokens.toLocaleString(), icon: Layers },
              { label: "Output tokens", value: metrics.outputTokens.toLocaleString(), icon: Layers },
              { label: "Calculated cost", value: `$${metrics.cost.toFixed(4)}`, icon: Coins, lime: true },
              { label: "Avg latency", value: `${metrics.avgLatency}ms`, icon: Clock },
              { label: "P95 latency", value: `${metrics.p95Latency}ms`, icon: Clock },
              { label: "Error rate", value: `${metrics.errorRate.toFixed(1)}%`, icon: AlertTriangle },
            ].map((m, idx) => {
              const Icon = m.icon;
              return (
                <Card key={m.label} className={`tx-card-enter tx-stagger-${(idx % 4) + 1} p-3.5`}>
                  <div className="flex items-center justify-between text-[#9CA3AF]">
                    <span className="text-[11px]">{m.label}</span>
                    <Icon className="h-3.5 w-3.5 text-[#959DA9]" />
                  </div>
                  <p
                    className={`mt-1.5 font-mono text-lg font-semibold tabular-nums ${
                      m.lime ? "text-[#C4F765]" : "text-[#F4F5F6]"
                    }`}
                  >
                    {m.value}
                  </p>
                </Card>
              );
            })}
          </div>

          {/* Analytics Charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Stacked Bar: Daily Input vs Output Tokens */}
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Daily input &amp; output tokens</CardTitle>
                <ChartKey items={[["Input", "#C4F765"], ["Output", "#919BAA"]]} />
              </CardHeader>
              <CardContent>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart margin={chartMargin} data={dailySeries}>
                      <CartesianGrid {...chartGrid} />
                      <XAxis {...xAxis} dataKey="date" />
                      <YAxis {...yAxis} allowDecimals={false} tickFormatter={formatCount} />
                      <Tooltip {...barTooltip} formatter={value => Number(value).toLocaleString()} />
                      <Bar isAnimationActive={false} dataKey="input" stackId="tok" fill="#C4F765" name="Input" maxBarSize={42} />
                      <Bar isAnimationActive={false} dataKey="output" stackId="tok" fill="#919BAA" name="Output" maxBarSize={42} radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Line Chart: Expenditure Over Time */}
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Expenditure over time</CardTitle>
                <Badge variant="warning">Estimated + Verified</Badge>
              </CardHeader>
              <CardContent>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart margin={chartMargin} data={dailySeries}>
                      <CartesianGrid {...chartGrid} />
                      <XAxis {...xAxis} dataKey="date" />
                      <YAxis {...yAxis} tickFormatter={moneyTick} />
                      <Tooltip {...chartTooltip}
                        formatter={val => [money(Number(val)), "Cost"]}
                      />
                      <Line isAnimationActive={false} type="linear" dataKey="cost" stroke="#C4F765" strokeWidth={2} dot={{ r: 3, fill: "#C4F765" }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Provider Cost Distribution (Cross-Filterable) */}
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Provider cost distribution</CardTitle>
                <span className="text-[11px] text-[#959DA9]">Click to filter</span>
              </CardHeader>
              <CardContent className="space-y-3">
                {providerDist.map((p) => {
                  const active = providerFilter === p.name;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        setProviderFilter(active ? "All" : p.name)
                      }
                      className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-xs transition-colors ${
                        active
                          ? "border-[#C4F765] bg-[#1E2024]"
                          : "border-[#2B2E33] bg-[#0C0D0F] hover:border-[#3B3F46]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 text-[#F4F5F6]">
                        <ProviderLogo provider={p.name} size="sm" />
                        {p.name}
                      </span>
                      <span className="font-mono text-[#C4F765]">
                        ${p.cost.toFixed(4)}
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Model-wise Consumption & Top Projects */}
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Model consumption</CardTitle>
                <span className="text-[11px] text-[#959DA9]">Tokens</span>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {modelDist.map((m) => (
                  <div
                    key={m.model}
                    className="flex items-center justify-between rounded-md border border-[#2B2E33] bg-[#0C0D0F] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-mono text-[#F4F5F6]">
                      {m.model}
                    </span>
                    <span className="font-mono tabular-nums text-[#9CA3AF]">
                      {m.tokens.toLocaleString()}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Top projects (click to filter)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {topProjects.map((tp) => {
                  const active = projectFilter === tp.project;
                  return (
                    <button
                      key={tp.project}
                      type="button"
                      onClick={() =>
                        setProjectFilter(active ? "All" : tp.project)
                      }
                      className="block w-full space-y-1 text-left"
                    >
                      <div className="flex justify-between text-xs">
                        <span
                          className={
                            active ? "font-medium text-[#C4F765]" : "text-[#F4F5F6]"
                          }
                        >
                          {tp.project}
                        </span>
                        <span className="font-mono text-[#9CA3AF]">
                          ${tp.cost.toFixed(4)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-sm bg-[#1E2024]">
                        <div
                          className="tx-bar h-full bg-[#C4F765]"
                          style={{ width: `${tp.pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Request Volume & Error Trends */}
            <Card className="lg:col-span-12">
              <CardHeader>
                <CardTitle>Request volume &amp; error trends</CardTitle>
                <ChartKey items={[["Requests", "#C4F765"], ["Errors", "#EF6464"]]} />
              </CardHeader>
              <CardContent>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart margin={chartMargin} data={dailySeries}>
                      <CartesianGrid {...chartGrid} />
                      <XAxis {...xAxis} dataKey="date" />
                      <YAxis {...yAxis} allowDecimals={false} tickFormatter={formatCount} />
                      <Tooltip {...chartTooltip} formatter={value => Number(value).toLocaleString()} />
                      <Line isAnimationActive={false} type="linear" dataKey="requests" stroke="#C4F765" strokeWidth={2} name="Requests" />
                      <Line isAnimationActive={false} type="linear" dataKey="errors" stroke="#EF6464" strokeDasharray="5 4" strokeWidth={2} name="Errors" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Request Logs Table */}
          <Card>
            <CardHeader className="flex-wrap">
              <div className="flex items-center gap-2">
                <CardTitle>Request logs</CardTitle>
                <Badge variant="muted">{filteredLogs.length}</Badge>
              </div>
              <div className="relative w-56">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#959DA9]" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search ID, model, project..."
                  className="py-1.5 pl-8 text-xs"
                />
              </div>
            </CardHeader>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-medium">Timestamp</th>
                    <th className="px-3.5 py-2.5 font-medium">Project</th>
                    <th className="px-3.5 py-2.5 font-medium">Provider / Model</th>
                    <th className="px-3.5 py-2.5 font-medium text-right">In / Out</th>
                    <th className="px-3.5 py-2.5 font-medium text-right">Est. Cost</th>
                    <th className="px-3.5 py-2.5 font-medium text-right">Latency</th>
                    <th className="px-3.5 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2E33]">
                  {pagedLogs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="cursor-pointer transition-colors hover:bg-[#1E2024]/70"
                    >
                      <td className="px-3.5 py-2.5 font-mono text-[#9CA3AF]">
                        {log.timestamp}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#F4F5F6]">
                        {log.project}{" "}
                        <span className="ml-1 font-mono text-[10px] text-[#959DA9]">
                          [{log.env === "production" ? "prod" : "dev"}]
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className="inline-flex items-center gap-2 font-mono text-[#F4F5F6]">
                          <ProviderLogo provider={log.provider} size="sm" />
                          {log.model}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#9CA3AF]">
                        {log.inputTokens.toLocaleString()} / {log.outputTokens.toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#C4F765]">
                        ${log.costUsd.toFixed(4)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#9CA3AF]">
                        {log.latencyMs}ms
                      </td>
                      <td className="px-3.5 py-2.5">
                        <Badge
                          variant={
                            log.status === "200 OK"
                              ? "success"
                              : log.status === "429 Rate Limit"
                                ? "warning"
                                : "error"
                          }
                        >
                          {log.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-[#2B2E33] px-4 py-2.5 text-xs text-[#9CA3AF]">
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
          </Card>
        </>
      )}

      {/* Request Inspection Drawer */}
      {selectedLog && (
        <div className="tx-backdrop-enter fixed inset-0 z-50 flex justify-end bg-black/60">
          <div className="tx-drawer-right flex h-full w-full max-w-md flex-col border-l border-[#2B2E33] bg-[#17191C]">
            <div className="flex items-center justify-between border-b border-[#2B2E33] px-5 py-4">
              <div>
                <p className="font-mono text-xs text-[#C4F765]">{selectedLog.id}</p>
                <h3 className="text-sm font-semibold text-[#F4F5F6]">
                  Request telemetry inspection
                </h3>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                aria-label="Close drawer"
                className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#1E2024] hover:text-[#F4F5F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="divide-y divide-[#2B2E33] rounded-md border border-[#2B2E33] bg-[#0C0D0F]">
                {[
                  ["Timestamp", selectedLog.timestamp],
                  ["Environment", selectedLog.env],
                  ["Project", selectedLog.project],
                  ["Provider", selectedLog.provider],
                  ["Model", selectedLog.model],
                  ["Observed Input", `${selectedLog.inputTokens.toLocaleString()} tokens`],
                  ["Observed Output", `${selectedLog.outputTokens.toLocaleString()} tokens`],
                  ["Calculated Cost", `$${selectedLog.costUsd.toFixed(4)}`],
                  ["Billing Source", selectedLog.billingType],
                  ["Latency", `${selectedLog.latencyMs} ms`],
                  ["Status", selectedLog.status],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between px-3.5 py-2.5">
                    <span className="text-[#9CA3AF]">{k}</span>
                    <span className="font-mono text-[#F4F5F6]">{v}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3 text-[#9CA3AF]">
                <p className="font-medium text-[#F4F5F6]">Privacy &amp; payload policy</p>
                <p className="mt-1">
                  Raw prompts and model completions are not stored or exposed in telemetry logs by default.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChartKey({ items }: { items: [string, string][] }) {
  return (
    <div className="flex gap-4 text-xs text-[#C1C6CE]">
      {items.map(([label, color]) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span style={{ backgroundColor: color }} className="size-2 rounded-full" />{label}
        </span>
      ))}
    </div>
  );
}
