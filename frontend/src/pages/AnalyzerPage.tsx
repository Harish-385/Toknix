import { chartTooltip } from "../components/ui/chart";
import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertTriangle,
  Code2,
  Copy,
  Eye,
  Pencil,
  Play,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Select } from "../components/ui/Input";
import {
  api,
  type CostEstimateResult,
  type ModelInfo,
  type PromptAnalyzeResult,
} from "../services/api";

const DONUT_COLORS = ["#C4F765", "#B8C39E", "#9CA3AF", "#EAB54E", "#7D88A4"];

const DEFAULT_PROMPT = `# System Role
You are a senior software architect reviewing distributed systems.

# Context
Please kindly note that the API gateway handles authentication, rate limiting, and routing for all downstream microservices. Please kindly note that the API gateway handles authentication, rate limiting, and routing for all downstream microservices.

# Instructions
In order to complete this review, summarize the architecture in 3 concise bullet points.

# Output Format
Return a Markdown bulleted list with clear headings.`;

function HighlightedMarkdown({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="min-h-[240px] max-h-[340px] overflow-auto px-4 py-3 font-mono text-sm leading-6">
      {lines.map((line, i) => {
        const isHeading = /^#{1,4}\s+/.test(line);
        const isBullet = /^\s*[-*]\s+/.test(line);
        return (
          <div
            key={i}
            className={
              isHeading
                ? "font-semibold text-[#C4F765]"
                : isBullet
                  ? "text-[#4ADE80]"
                  : "text-[#F4F5F6]"
            }
          >
            {line || " "}
          </div>
        );
      })}
    </div>
  );
}

export function AnalyzerPage({
  models,
  onError,
}: {
  models: ModelInfo[];
  onError: (msg: string | null) => void;
}) {
  const [promptText, setPromptText] = useState(DEFAULT_PROMPT);
  const [editorView, setEditorView] = useState<"edit" | "highlight">("edit");
  const [modelId, setModelId] = useState("gpt-4o");
  const [encodingOverride, setEncodingOverride] = useState("auto");
  const [showDiff, setShowDiff] = useState(true);
  const [copiedOrig, setCopiedOrig] = useState(false);
  const [copiedOpt, setCopiedOpt] = useState(false);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PromptAnalyzeResult | null>(null);
  const [costResult, setCostResult] = useState<CostEstimateResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const lineCount = Math.max(10, promptText.split("\n").length);
  const selectedModel = models.find((m) => m.id === modelId);

  const handleAnalyze = async () => {
    setLoading(true);
    onError(null);
    try {
      const enc = encodingOverride === "auto" ? undefined : encodingOverride;
      const [res, cost] = await Promise.all([
        api.analyzePrompt(promptText, modelId, enc),
        api.countTokens(promptText, modelId, enc).then((tokRes) =>
          api.estimateCost({
            model_id: modelId,
            input_tokens: tokRes.tokens,
            output_tokens: 0,
            requests_per_day: 1,
            cached_input_tokens: 0,
          })
        ),
      ]);
      setResult(res);
      setCostResult(cost);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Prompt analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void handleAnalyze();
    }
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPromptText(reader.result);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const contextPct =
    result && selectedModel
      ? Math.min(100, (result.total_tokens / selectedModel.context_window) * 100)
      : 0;

  const diffInfo = useMemo(() => {
    if (!result) return { origLines: [], optLines: [], savedUsd: 0 };
    const origLines = promptText.trim().split("\n");
    const optLines = result.optimized_prompt.trim().split("\n");
    const tokensSaved = Math.max(0, result.total_tokens - result.optimized_tokens);
    const savedUsd = selectedModel
      ? (tokensSaved / 1_000_000) * selectedModel.input_per_1m
      : 0;
    return { origLines, optLines, savedUsd };
  }, [result, promptText, selectedModel]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
          Prompt Analyzer
        </h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Structured prompt diagnostics, section-level token breakdown, and redundancy optimization.
        </p>
      </div>

      {/* Top Split-Screen Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Markdown Prompt Editor */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-wrap">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#C4F765]" />
              <CardTitle>Prompt editor</CardTitle>
              <div className="ml-2 inline-flex rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-0.5">
                <button
                  type="button"
                  onClick={() => setEditorView("edit")}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs ${
                    editorView === "edit"
                      ? "bg-[#1E2024] text-[#C4F765]"
                      : "text-[#9CA3AF] hover:text-[#F4F5F6]"
                  }`}
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setEditorView("highlight")}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs ${
                    editorView === "highlight"
                      ? "bg-[#1E2024] text-[#C4F765]"
                      : "text-[#9CA3AF] hover:text-[#F4F5F6]"
                  }`}
                >
                  <Eye className="h-3 w-3" /> Highlighted
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                aria-label="Model"
                className="w-40 py-1 text-xs"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.provider} · {m.name}
                  </option>
                ))}
              </Select>
              <Select
                value={encodingOverride}
                onChange={(e) => setEncodingOverride(e.target.value)}
                aria-label="Tokenizer"
                className="w-32 py-1 font-mono text-xs"
              >
                <option value="auto">Auto enc</option>
                <option value="cl100k_base">cl100k_base</option>
                <option value="o200k_base">o200k_base</option>
                <option value="p50k_base">p50k_base</option>
              </Select>
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            <div className="flex overflow-hidden rounded-md border border-[#2B2E33] bg-[#0C0D0F]">
              <div
                aria-hidden="true"
                className="min-w-[40px] select-none border-r border-[#2B2E33] bg-[#1E2024] px-2.5 py-3 text-right font-mono text-xs leading-6 text-[#959DA9]"
              >
                {Array.from({ length: lineCount }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              {editorView === "edit" ? (
                <textarea
                  rows={10}
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  aria-label="Prompt editor"
                  placeholder="Write or paste a prompt (# System Role, # Context, # Instructions)..."
                  className="w-full resize-y bg-transparent px-4 py-3 font-mono text-sm leading-6 text-[#F4F5F6] placeholder:text-[#959DA9] focus:outline-none"
                />
              ) : (
                <div className="w-full">
                  <HighlightedMarkdown text={promptText} />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[#959DA9]">
                Shortcut: Ctrl+Enter / Cmd+Enter to analyze
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".txt,.md"
                  onChange={handleImport}
                  className="hidden"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" /> Import
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(promptText);
                    setCopiedOrig(true);
                    setTimeout(() => setCopiedOrig(false), 1500);
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedOrig ? "Copied" : "Copy"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setPromptText("");
                    setResult(null);
                    setCostResult(null);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </Button>
                <Button onClick={handleAnalyze} loading={loading}>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Analyze Prompt
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Metrics + Donut */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Prompt telemetry</CardTitle>
            {result && <Badge variant="lime">{result.encoding}</Badge>}
          </CardHeader>
          <CardContent>
            {!result ? (
              <EmptyState
                title="No prompt analyzed"
                description="Click Analyze Prompt (or press Ctrl+Enter) to inspect sections, costs, and optimization hints."
              />
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {[
                    {
                      label: "Input tokens",
                      value: result.total_tokens.toLocaleString(),
                      lime: true,
                    },
                    {
                      label: "Est. input cost",
                      value: `$${(costResult?.per_request_usd ?? 0).toFixed(6)}`,
                      lime: true,
                    },
                    {
                      label: "Chars / token",
                      value: String(result.chars_per_token),
                    },
                    {
                      label: "Characters",
                      value: result.characters.toLocaleString(),
                    },
                    {
                      label: "Words",
                      value: result.words.toLocaleString(),
                    },
                    {
                      label: "Context used",
                      value: `${contextPct.toFixed(2)}%`,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-2.5"
                    >
                      <p className="text-[11px] text-[#9CA3AF]">{item.label}</p>
                      <p
                        className={`mt-0.5 truncate font-mono text-sm font-semibold tabular-nums ${
                          item.lime ? "text-[#C4F765]" : "text-[#F4F5F6]"
                        }`}
                      >
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Donut Chart */}
                <div className="flex flex-col items-center gap-4 rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 sm:flex-row">
                  <div className="relative h-36 w-36 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          isAnimationActive={false}
                          startAngle={90}
                          endAngle={-270}
                          data={result.sections}
                          dataKey="tokens"
                          nameKey="label"
                          cx="50%"
                          cy="50%"
                          innerRadius={42}
                          outerRadius={58}
                          paddingAngle={2}
                          stroke="none"
                        >
                          {result.sections.map((sec, idx) => (
                            <Cell
                              key={sec.index}
                              fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip {...chartTooltip}
                          formatter={val => `${Number(val).toLocaleString()} tokens`}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-mono text-sm font-semibold text-[#F4F5F6]">
                        {result.total_tokens}
                      </span>
                      <span className="text-[10px] text-[#959DA9]">tokens</span>
                    </div>
                  </div>

                  <div className="max-h-52 w-full min-w-0 flex-1 space-y-1.5 overflow-y-auto text-xs">
                    {result.sections.map((sec, idx) => (
                      <div
                        key={sec.index}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-sm"
                            style={{
                              backgroundColor:
                                DONUT_COLORS[idx % DONUT_COLORS.length],
                            }}
                          />
                          <span className="break-all text-[#F4F5F6]">
                            {sec.label}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[#9CA3AF]">
                          {sec.percentage}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Section Breakdown + Optimization Diagnostics */}
      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Section Analysis */}
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Section analysis</CardTitle>
                <Badge variant="muted">{result.sections.length} section(s)</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                {result.sections.map((sec) => (
                  <div
                    key={sec.index}
                    className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F4F5F6]">
                        {sec.label}
                        {sec.is_heavy && (
                          <Badge variant="warning" className="ml-2">
                            Heavy
                          </Badge>
                        )}
                      </span>
                      <span className="font-mono tabular-nums text-[#9CA3AF]">
                        {sec.tokens.toLocaleString()} tok ({sec.percentage}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-sm bg-[#0C0D0F]">
                      <div
                        className={`tx-bar h-full ${
                          sec.is_heavy ? "bg-[#EAB54E]" : "bg-[#C4F765]"
                        }`}
                        style={{ width: `${sec.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Optimization Diagnostics */}
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-[#C4F765]" />
                  Optimization diagnostics
                </CardTitle>
                <Badge variant="lime">
                  {(result.opportunities ?? []).length} finding(s)
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {(result.opportunities ?? []).map((op, i) => (
                  <div
                    key={i}
                    className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="muted">
                        {op.category ?? "Diagnostic"}
                      </Badge>
                      {op.savings_tokens > 0 && (
                        <Badge variant="lime">
                          -{op.savings_tokens.toLocaleString()} tokens
                        </Badge>
                      )}
                    </div>
                    <p className="mt-2 text-xs font-medium text-[#F4F5F6]">
                      {op.issue ?? op.message}
                    </p>
                    {op.suggestion && (
                      <p className="mt-1 text-xs text-[#9CA3AF]">
                        {op.suggestion}
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Original vs Optimized Prompt Comparison */}
          <Card>
            <CardHeader className="flex-wrap">
              <div className="flex items-center gap-3">
                <CardTitle>Original vs Optimized Prompt</CardTitle>
                <Badge variant="lime">
                  {result.reduction_pct}% reduction ({result.total_tokens} &rarr;{" "}
                  {result.optimized_tokens} tokens)
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowDiff((v) => !v)}
                >
                  {showDiff ? "Hide viewer" : "Show viewer"}
                </Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(result.optimized_prompt);
                    setCopiedOpt(true);
                    setTimeout(() => setCopiedOpt(false), 1500);
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedOpt ? "Copied Optimized" : "Copy Optimized"}
                </Button>
              </div>
            </CardHeader>

            {showDiff && (
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#9CA3AF]">
                        Original prompt
                      </span>
                      <span className="font-mono text-[#F4F5F6]">
                        {result.total_tokens} tokens
                      </span>
                    </div>
                    <div className="max-h-56 overflow-auto space-y-0.5 font-mono text-xs leading-5">
                      {diffInfo.origLines.map((line, i) => {
                        const removed = !diffInfo.optLines.includes(line);
                        return (
                          <div
                            key={i}
                            className={
                              removed
                                ? "bg-[#EF6464]/15 px-1.5 text-[#EF6464]"
                                : "px-1.5 text-[#9CA3AF]"
                            }
                          >
                            {line || " "}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#C4F765]">
                        Optimized prompt
                      </span>
                      <span className="font-mono text-[#C4F765]">
                        {result.optimized_tokens} tokens
                      </span>
                    </div>
                    <div className="max-h-56 overflow-auto space-y-0.5 font-mono text-xs leading-5">
                      {diffInfo.optLines.map((line, i) => {
                        const changed = !diffInfo.origLines.includes(line);
                        return (
                          <div
                            key={i}
                            className={
                              changed
                                ? "bg-[#C4F765]/12 px-1.5 text-[#C4F765]"
                                : "px-1.5 text-[#F4F5F6]"
                            }
                          >
                            {line || " "}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#2B2E33] bg-[#1E2024] px-4 py-2.5 text-xs">
                  <span className="flex items-center gap-2 text-[#9CA3AF]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#EAB54E]" />
                    Quality impact is not evaluated automatically. Verify output fidelity on your eval suite before deploying.
                  </span>
                  <span className="font-mono text-[#C4F765]">
                    Est. input savings: ~${diffInfo.savedUsd.toFixed(6)} / req
                  </span>
                </div>
              </CardContent>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
