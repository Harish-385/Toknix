import { barTooltip, money, moneyTick, xAxis, yAxis } from "../components/ui/chart";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckSquare,
  ExternalLink,
  GitCompare,
  Search,
  Square,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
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
import {
  api,
  type ModelCompareItem,
  type ModelInfo,
} from "../services/api";

type SortKey = "model_name" | "input_per_1m" | "output_per_1m" | "context_window" | "monthly_usd";

export function ComparisonPage({
  models,
  registryVersion,
  onError,
}: {
  models: ModelInfo[];
  registryVersion: string;
  onError: (msg: string | null) => void;
}) {
  const [inputTokens, setInputTokens] = useState(2000);
  const [outputTokens, setOutputTokens] = useState(800);
  const [reqPerDay, setReqPerDay] = useState(500);

  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("All");
  const [capabilityFilter, setCapabilityFilter] = useState("All");
  const [contextFilter, setContextFilter] = useState("0");
  const [sortKey, setSortKey] = useState<SortKey>("monthly_usd");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const [selectedIds, setSelectedIds] = useState<string[]>([
    "gpt-4o",
    "claude-3-7-sonnet",
    "gemini-2.5-pro",
  ]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ModelCompareItem[]>([]);

  const providers = useMemo(
    () => ["All", ...Array.from(new Set(models.map((m) => m.provider)))],
    [models]
  );

  const capabilities = useMemo(
    () => ["All", ...Array.from(new Set(models.flatMap((m) => m.capabilities)))],
    [models]
  );

  const runCompare = async () => {
    setLoading(true);
    onError(null);
    try {
      const res = await api.compareModels(inputTokens, outputTokens, reqPerDay, 30);
      setResults(res.results);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Comparison failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runCompare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minCtx = Number(contextFilter) || 0;

    return results
      .filter((r) => {
        if (providerFilter !== "All" && r.provider !== providerFilter) return false;
        if (
          capabilityFilter !== "All" &&
          !r.capabilities.includes(capabilityFilter)
        )
          return false;
        if (r.context_window < minCtx) return false;
        if (
          q &&
          !r.model_name.toLowerCase().includes(q) &&
          !r.provider.toLowerCase().includes(q) &&
          !r.model_id.toLowerCase().includes(q)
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
  }, [results, search, providerFilter, capabilityFilter, contextFilter, sortKey, sortDir]);

  const lowestCostId = useMemo(() => {
    if (filtered.length === 0) return null;
    const minRow = [...filtered].sort((a, b) => a.monthly_usd - b.monthly_usd)[0];
    return minRow?.model_id ?? null;
  }, [filtered]);

  const selectedModels = useMemo(
    () => results.filter((r) => selectedIds.includes(r.model_id)),
    [results, selectedIds]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 text-[#959DA9]" />;
    return sortDir === "asc" ? (
      <ArrowUp className="h-3 w-3 text-[#C4F765]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#C4F765]" />
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
              Model Comparison
            </h1>
            {registryVersion && (
              <Badge variant="muted">Registry v{registryVersion}</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            LLM intelligence directory comparing verified pricing, context windows, and workload spend.
          </p>
        </div>

        <Badge variant="lime">{selectedModels.length} selected for comparison</Badge>
      </div>

      {/* Filters & Workload Bar */}
      <Card>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#959DA9]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search models..."
                className="pl-8 text-xs"
              />
            </div>

            <Select
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
              aria-label="Filter by provider"
              className="text-xs"
            >
              {providers.map((p) => (
                <option key={p} value={p}>
                  Provider: {p}
                </option>
              ))}
            </Select>

            <Select
              value={capabilityFilter}
              onChange={(e) => setCapabilityFilter(e.target.value)}
              aria-label="Filter by capability"
              className="text-xs"
            >
              {capabilities.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </Select>

            <Select
              value={contextFilter}
              onChange={(e) => setContextFilter(e.target.value)}
              aria-label="Filter by context window"
              className="text-xs"
            >
              <option value="0">Context: Any</option>
              <option value="100000">Context: &ge; 100K</option>
              <option value="200000">Context: &ge; 200K</option>
              <option value="1000000">Context: 1M</option>
            </Select>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#2B2E33] pt-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-36">
                <label className="mb-1 block text-[11px] text-[#9CA3AF]">
                  Input tokens / req
                </label>
                <Input
                  type="number"
                  min={0}
                  value={inputTokens}
                  onChange={(e) => setInputTokens(Number(e.target.value) || 0)}
                  className="py-1.5 font-mono text-xs tabular-nums"
                />
              </div>
              <div className="w-36">
                <label className="mb-1 block text-[11px] text-[#9CA3AF]">
                  Output tokens / req
                </label>
                <Input
                  type="number"
                  min={0}
                  value={outputTokens}
                  onChange={(e) => setOutputTokens(Number(e.target.value) || 0)}
                  className="py-1.5 font-mono text-xs tabular-nums"
                />
              </div>
              <div className="w-36">
                <label className="mb-1 block text-[11px] text-[#9CA3AF]">
                  Requests / day
                </label>
                <Input
                  type="number"
                  min={1}
                  value={reqPerDay}
                  onChange={(e) => setReqPerDay(Math.max(1, Number(e.target.value) || 1))}
                  className="py-1.5 font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            <Button onClick={runCompare} loading={loading} size="sm">
              <GitCompare className="h-3.5 w-3.5" />
              Recalculate Workload
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Model Directory Table */}
      {loading && results.length === 0 ? (
        <LoadingState label="Loading pricing registry..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No models match filters"
          description="Try resetting your search query or lowering the minimum context window filter."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch("");
                setProviderFilter("All");
                setCapabilityFilter("All");
                setContextFilter("0");
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <Card>
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                <tr>
                  <th className="w-10 px-3 py-2.5">Compare</th>
                  <th className="px-3 py-2.5 font-medium">
                    <button
                      onClick={() => toggleSort("model_name")}
                      className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                    >
                      Model <SortIcon col="model_name" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium text-right">
                    <button
                      onClick={() => toggleSort("input_per_1m")}
                      className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                    >
                      Input / 1M <SortIcon col="input_per_1m" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium text-right">
                    <button
                      onClick={() => toggleSort("output_per_1m")}
                      className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                    >
                      Output / 1M <SortIcon col="output_per_1m" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium text-right">
                    <button
                      onClick={() => toggleSort("context_window")}
                      className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                    >
                      Context <SortIcon col="context_window" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">Capabilities</th>
                  <th className="px-3 py-2.5 font-medium text-right">
                    <button
                      onClick={() => toggleSort("monthly_usd")}
                      className="inline-flex items-center gap-1 hover:text-[#F4F5F6]"
                    >
                      Est. Monthly <SortIcon col="monthly_usd" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2E33]">
                {filtered.map((r) => {
                  const isSelected = selectedIds.includes(r.model_id);
                  const isLowest = r.model_id === lowestCostId;
                  return (
                    <tr
                      key={r.model_id}
                      onClick={() => toggleSelect(r.model_id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-[#C4F765]/[0.06]"
                          : "hover:bg-[#1E2024]/70"
                      }`}
                    >
                      <td className="px-3 py-2.5 text-[#C4F765]">
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4" />
                        ) : (
                          <Square className="h-4 w-4 text-[#959DA9]" />
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <ProviderLogo provider={r.provider} size="sm" />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-[#F4F5F6]">
                                {r.model_name}
                              </span>
                              {isLowest && <Badge variant="lime">Lowest cost</Badge>}
                            </div>
                            <span className="text-[11px] text-[#959DA9]">
                              {r.provider}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#F4F5F6]">
                        ${r.input_per_1m.toFixed(2)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#F4F5F6]">
                        ${r.output_per_1m.toFixed(2)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#9CA3AF]">
                        {(r.context_window / 1000).toFixed(0)}K
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {r.capabilities.slice(0, 3).map((cap) => (
                            <Badge key={cap} variant="muted">
                              {cap}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-[#C4F765]">
                        ${r.monthly_usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Side-by-Side Comparison Workspace */}
      {selectedModels.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Horizontal Cost Comparison Bar Chart */}
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Monthly workload cost comparison</CardTitle>
                <span className="font-mono text-xs text-[#959DA9]">
                  {reqPerDay} req/day
                </span>
              </CardHeader>
              <CardContent>
                <div className="max-h-96 overflow-y-auto">
                  <ResponsiveContainer width="100%" height={Math.max(170, selectedModels.length * 46 + 54)}>
                    <BarChart
                      data={selectedModels}
                      layout="vertical"
                      margin={{ left: 5, right: 32 }}
                    >
                      <CartesianGrid stroke="#2B2E33" strokeDasharray="3 3" horizontal={false} />
                      <XAxis {...xAxis} type="number" tickFormatter={moneyTick} />
                      <YAxis {...yAxis} type="category" dataKey="model_name"
                        interval={0} width={132} tickFormatter={name => name.length > 17 ? name.slice(0, 14) + "..." : name} />
                      <Tooltip {...barTooltip} formatter={val => [money(Number(val)), "Monthly spend"]} />
                      <Bar isAnimationActive={false} dataKey="monthly_usd" maxBarSize={24}
                        fill="#C4F765" radius={[0, 5, 5, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-[11px] text-[#959DA9]">
                  Note: Latency and output quality benchmarks are omitted until measured against your evaluation suite.
                </p>
              </CardContent>
            </Card>

            {/* Side-by-Side Specs */}
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Selected model specifications</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedIds([])}
                >
                  Clear selection
                </Button>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-medium">Spec</th>
                      {selectedModels.map((m) => (
                        <th key={m.model_id} className="px-3.5 py-2.5 font-medium text-[#F4F5F6]">
                          <span className="inline-flex items-center gap-1.5">
                            <ProviderLogo provider={m.provider} size="sm" />
                            {m.model_name}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2E33]">
                    <tr>
                      <td className="px-3.5 py-2 text-[#9CA3AF]">Input / Output ($/1M)</td>
                      {selectedModels.map((m) => (
                        <td key={m.model_id} className="px-3.5 py-2 font-mono text-[#F4F5F6]">
                          ${m.input_per_1m} / ${m.output_per_1m}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2 text-[#9CA3AF]">Cached Input ($/1M)</td>
                      {selectedModels.map((m) => (
                        <td key={m.model_id} className="px-3.5 py-2 font-mono text-[#9CA3AF]">
                          {m.cached_input_per_1m !== null
                            ? `$${m.cached_input_per_1m}`
                            : "N/A"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2 text-[#9CA3AF]">Context Window</td>
                      {selectedModels.map((m) => (
                        <td key={m.model_id} className="px-3.5 py-2 font-mono text-[#F4F5F6]">
                          {m.context_window.toLocaleString()}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2 text-[#9CA3AF]">Tokenizer</td>
                      {selectedModels.map((m) => (
                        <td key={m.model_id} className="px-3.5 py-2 font-mono text-[#9CA3AF]">
                          {m.tokenizer}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2 text-[#9CA3AF]">Est. Monthly</td>
                      {selectedModels.map((m) => (
                        <td key={m.model_id} className="px-3.5 py-2 font-mono font-semibold text-[#C4F765]">
                          ${m.monthly_usd.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2 text-[#9CA3AF]">Source & Verified</td>
                      {selectedModels.map((m) => (
                        <td key={m.model_id} className="px-3.5 py-2 font-mono text-[11px] text-[#959DA9]">
                          {m.verified_at} ·{" "}
                          <a
                            href={m.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[#C4F765] hover:underline"
                          >
                            Pricing <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
