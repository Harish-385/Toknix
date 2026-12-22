import { barTooltip, chartGrid, chartMargin, money, moneyTick, xAxis, yAxis } from "../components/ui/chart";
import { useEffect, useMemo, useState } from "react";
import { Copy, DollarSign, Download, ExternalLink, Sliders } from "lucide-react";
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
import { EmptyState } from "../components/ui/EmptyState";
import { Input, Select } from "../components/ui/Input";
import {
  api,
  type CostEstimateResult,
  type ModelCompareItem,
  type ModelInfo,
} from "../services/api";

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#9CA3AF]">{label}</label>
        <Input
          type="number"
          min={min}
          value={value}
          onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
          className="w-28 py-1 text-right font-mono text-xs tabular-nums"
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-[#C4F765]"
      />
    </div>
  );
}

export function EstimatorPage({
  models,
  onError,
}: {
  models: ModelInfo[];
  onError: (msg: string | null) => void;
}) {
  const providers = useMemo(
    () => Array.from(new Set(models.map((m) => m.provider))),
    [models]
  );

  const [provider, setProvider] = useState("OpenAI");
  const [modelId, setModelId] = useState("gpt-4o-mini");
  const [customMode, setCustomMode] = useState(false);
  const [customInPrice, setCustomInPrice] = useState(2.0);
  const [customOutPrice, setCustomOutPrice] = useState(8.0);

  const [inputTokens, setInputTokens] = useState(10000);
  const [outputTokens, setOutputTokens] = useState(2000);
  const [cachedTokens, setCachedTokens] = useState(0);
  const [reqPerDay, setReqPerDay] = useState(100);
  const [activeDays, setActiveDays] = useState(30);

  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<CostEstimateResult | null>(null);
  const [alternatives, setAlternatives] = useState<ModelCompareItem[]>([]);

  const providerModels = useMemo(
    () => models.filter((m) => m.provider === provider),
    [models, provider]
  );

  const selectedModel = models.find((m) => m.id === modelId);

  useEffect(() => {
    if (providerModels.length > 0 && !providerModels.some((m) => m.id === modelId)) {
      setModelId(providerModels[0].id);
    }
  }, [providerModels, modelId]);

  useEffect(() => {
    if (selectedModel && !customMode) {
      setCustomInPrice(selectedModel.input_per_1m);
      setCustomOutPrice(selectedModel.output_per_1m);
    }
  }, [selectedModel, customMode]);

  const handleEstimate = async () => {
    setLoading(true);
    onError(null);
    try {
      const [est, cmp] = await Promise.all([
        api.estimateCost({
          model_id: customMode ? "custom" : modelId,
          input_tokens: inputTokens,
          output_tokens: outputTokens,
          requests_per_day: reqPerDay,
          cached_input_tokens: cachedTokens,
          active_days_per_month: activeDays,
          custom_input_per_1m: customMode ? customInPrice : null,
          custom_output_per_1m: customMode ? customOutPrice : null,
        }),
        api.compareModels(inputTokens, outputTokens, reqPerDay, activeDays),
      ]);
      setResult(est);
      setAlternatives(cmp.results.slice(0, 5));
    } catch (err) {
      onError(err instanceof Error ? err.message : "Cost estimation failed.");
    } finally {
      setLoading(false);
    }
  };

  const twelveMonthData = useMemo(() => {
    if (!result) return [];
    return Array.from({ length: 12 }, (_, idx) => ({
      month: `M${idx + 1}`,
      monthly: result.monthly_usd,
      cumulative: Number((result.monthly_usd * (idx + 1)).toFixed(2)),
    }));
  }, [result]);

  const scalingScenarios = useMemo(() => {
    if (!result) return [];
    return [100, 1000, 10000].map((reqs) => {
      const daily = result.per_request_usd * reqs;
      const monthly = daily * activeDays;
      return {
        reqs,
        daily: Number(daily.toFixed(2)),
        monthly: Number(monthly.toFixed(2)),
        yearly: Number((monthly * 12).toFixed(2)),
      };
    });
  }, [result, activeDays]);

  const copySummary = async () => {
    if (!result) return;
    const summary = [
      `Toknix Cost Estimate (${result.provider} · ${result.model_name})`,
      `Workload: ${result.input_tokens} in / ${result.output_tokens} out / ${result.cached_input_tokens} cached, ${result.requests_per_day} req/day x ${result.active_days_per_month} days`,
      `Per Request: $${result.per_request_usd}`,
      `Daily: $${result.daily_usd} | Monthly: $${result.monthly_usd} | Annual: $${result.yearly_usd}`,
    ].join("\n");
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const exportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `toknix-estimate-${result.model_id.replace("/", "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalBreakdown = result
    ? result.breakdown.input_usd +
      result.breakdown.cached_input_usd +
      result.breakdown.output_usd
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
          Cost Estimator
        </h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Precision financial modeling for LLM workloads using decimal arithmetic and registry billing rules.
        </p>
      </div>

      {/* 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Configuration */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#C4F765]" />
              Workload configuration
            </CardTitle>
            <button
              type="button"
              onClick={() => setCustomMode((v) => !v)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                customMode
                  ? "border-[#C4F765] bg-[#C4F765]/12 text-[#C4F765]"
                  : "border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF] hover:text-[#F4F5F6]"
              }`}
            >
              {customMode ? "Custom pricing: ON" : "Custom pricing"}
            </button>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9CA3AF]">
                  AI Provider
                </label>
                <Select
                  value={provider}
                  disabled={customMode}
                  onChange={(e) => setProvider(e.target.value)}
                >
                  {providers.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9CA3AF]">
                  Model
                </label>
                <Select
                  value={modelId}
                  disabled={customMode}
                  onChange={(e) => setModelId(e.target.value)}
                >
                  {providerModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-md border border-[#2B2E33] bg-[#1E2024] p-3">
              <div>
                <label className="mb-1 block text-[11px] text-[#9CA3AF]">
                  Input price ($ / 1M)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  disabled={!customMode}
                  value={customInPrice}
                  onChange={(e) => setCustomInPrice(Number(e.target.value) || 0)}
                  className="font-mono text-xs tabular-nums disabled:opacity-60"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#9CA3AF]">
                  Output price ($ / 1M)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  disabled={!customMode}
                  value={customOutPrice}
                  onChange={(e) => setCustomOutPrice(Number(e.target.value) || 0)}
                  className="font-mono text-xs tabular-nums disabled:opacity-60"
                />
              </div>
            </div>

            <div className="space-y-3.5">
              <SliderField
                label="Input tokens / request"
                value={inputTokens}
                min={0}
                max={128000}
                step={250}
                onChange={setInputTokens}
              />
              <SliderField
                label="Output tokens / request"
                value={outputTokens}
                min={0}
                max={32000}
                step={100}
                onChange={setOutputTokens}
              />
              {(customMode || selectedModel?.cached_input_per_1m !== null) && (
                <SliderField
                  label="Cached input tokens / request"
                  value={cachedTokens}
                  min={0}
                  max={inputTokens}
                  step={250}
                  onChange={setCachedTokens}
                />
              )}
              <SliderField
                label="Requests / day"
                value={reqPerDay}
                min={1}
                max={50000}
                step={50}
                onChange={setReqPerDay}
              />
              <SliderField
                label="Active days / month"
                value={activeDays}
                min={1}
                max={31}
                step={1}
                onChange={setActiveDays}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={handleEstimate} loading={loading}>
                <DollarSign className="h-4 w-4" />
                Calculate Estimate
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right: Financial Projections */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Financial projections</CardTitle>
            {result && (
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={copySummary}>
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "Copied" : "Copy"}
                </Button>
                <Button variant="secondary" size="sm" onClick={exportJson}>
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {!result ? (
              <EmptyState
                title="No estimate calculated"
                description="Adjust workload parameters and click Calculate Estimate to project monthly and annual AI spend."
                action={
                  <Button onClick={handleEstimate} loading={loading}>
                    Calculate Estimate
                  </Button>
                }
              />
            ) : (
              <div className="space-y-5">
                <div className="rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#9CA3AF]">
                      Estimated monthly expenditure ({result.active_days_per_month}d)
                    </span>
                    <Badge variant="warning">Estimated</Badge>
                  </div>
                  <p className="mt-2 font-mono text-4xl font-semibold tabular-nums text-[#C4F765]">
                    ${result.monthly_usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="ml-2 text-sm font-normal text-[#9CA3AF]">
                      / month
                    </span>
                  </p>
                  <p className="mt-1.5 font-mono text-xs text-[#959DA9]">
                    {result.monthly_tokens.toLocaleString()} total monthly tokens
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Cost / request", value: `$${result.per_request_usd}` },
                    { label: "Daily spend", value: `$${result.daily_usd}` },
                    { label: "Annual (12m)", value: `$${result.yearly_usd.toLocaleString()}` },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3"
                    >
                      <p className="text-xs text-[#9CA3AF]">{m.label}</p>
                      <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#F4F5F6]">
                        {m.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Cost Breakdown Bars */}
                <div className="space-y-2.5 rounded-md border border-[#2B2E33] bg-[#1E2024] p-3.5">
                  <p className="text-xs font-medium text-[#F4F5F6]">
                    Per-request cost distribution
                  </p>
                  {[
                    {
                      label: "Input tokens",
                      val: result.breakdown.input_usd,
                      color: "bg-[#C4F765]",
                    },
                    {
                      label: "Output tokens",
                      val: result.breakdown.output_usd,
                      color: "bg-[#4ADE80]",
                    },
                    {
                      label: "Cached input",
                      val: result.breakdown.cached_input_usd,
                      color: "bg-[#9CA3AF]",
                    },
                  ].map((item) => {
                    const pct =
                      totalBreakdown > 0 ? (item.val / totalBreakdown) * 100 : 0;
                    return (
                      <div key={item.label} className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-[#9CA3AF]">{item.label}</span>
                          <span className="font-mono tabular-nums text-[#F4F5F6]">
                            ${item.val} ({pct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-sm bg-[#0C0D0F]">
                          <div
                            className={`tx-bar h-full ${item.color}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Source & Billing Assumptions */}
                <div className="rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 text-xs text-[#9CA3AF]">
                  <p className="text-[#F4F5F6] font-medium">Billing rules & assumptions</p>
                  <p className="mt-1">{result.billing_rules}</p>
                  {result.source_url && (
                    <p className="mt-1.5 font-mono text-[11px] text-[#959DA9]">
                      Verified {result.verified_at} ·{" "}
                      <a
                        href={result.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 text-[#C4F765] hover:underline"
                      >
                        Official pricing <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Additional Financial Sections */}
      {result && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* 12-Month Projection */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>12-month cumulative cost projection</CardTitle>
              <Badge variant="muted">Constant workload</Badge>
            </CardHeader>
            <CardContent>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart margin={chartMargin} data={twelveMonthData}>
                    <CartesianGrid {...chartGrid} />
                    <XAxis {...xAxis} dataKey="month" />
                    <YAxis {...yAxis} tickFormatter={moneyTick} />
                    <Tooltip {...barTooltip}
                      formatter={val => [money(Number(val)), "Cumulative spend"]}
                    />
                    <Bar isAnimationActive={false} dataKey="cumulative" fill="#C4F765" radius={[5, 5, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Scaling Scenarios */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Workload scaling scenarios</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Daily Req</th>
                    <th className="px-4 py-2.5 font-medium text-right">Daily</th>
                    <th className="px-4 py-2.5 font-medium text-right">Monthly</th>
                    <th className="px-4 py-2.5 font-medium text-right">Annual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2E33] font-mono tabular-nums">
                  {scalingScenarios.map((sc) => (
                    <tr key={sc.reqs} className="hover:bg-[#1E2024]/60">
                      <td className="px-4 py-3 text-[#F4F5F6]">
                        {sc.reqs.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-[#9CA3AF]">
                        ${sc.daily.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#C4F765]">
                        ${sc.monthly.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-[#F4F5F6]">
                        ${sc.yearly.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Alternative Models Side-by-Side */}
          {alternatives.length > 0 && (
            <Card className="lg:col-span-12">
              <CardHeader>
                <CardTitle>Alternative models under identical workload</CardTitle>
                <span className="font-mono text-xs text-[#959DA9]">
                  Lowest 5 per-request rates
                </span>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Model</th>
                      <th className="px-4 py-2.5 font-medium text-right">Per Request</th>
                      <th className="px-4 py-2.5 font-medium text-right">Monthly</th>
                      <th className="px-4 py-2.5 font-medium text-right">Annual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2E33] font-mono tabular-nums">
                    {alternatives.map((alt) => (
                      <tr key={alt.model_id} className="hover:bg-[#1E2024]/60">
                        <td className="px-4 py-2.5 font-sans">
                          <span className="inline-flex items-center gap-2 text-[#F4F5F6]">
                            <ProviderLogo provider={alt.provider} size="sm" />
                            <span>
                              {alt.model_name}{" "}
                              <span className="text-[#959DA9]">({alt.provider})</span>
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#9CA3AF]">
                          ${alt.per_request_usd}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#C4F765]">
                          ${alt.monthly_usd.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#F4F5F6]">
                          ${alt.yearly_usd.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
