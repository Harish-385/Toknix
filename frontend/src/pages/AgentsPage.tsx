import { useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  AlertTriangle,
  Bot,
  Download,
  Maximize2,
  Minimize2,
  RefreshCw,
} from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Select } from "../components/ui/Input";

type AgentStatus = "completed" | "running" | "failed";

interface AgentSpan {
  id: string;
  name: string;
  role: string;
  model: string;
  provider: string;
  status: AgentStatus;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  startMs: number;
  durationMs: number;
  startedAt: string;
  endedAt: string;
  parentSpan: string | null;
  childSpans: string[];
  retries: number;
  error: string | null;
  x: number;
  y: number;
}

interface TraceEdgeSpec {
  id: string;
  source: string;
  target: string;
  label?: string;
}

interface WorkflowRunTrace {
  id: string;
  workflowName: string;
  runLabel: string;
  status: AgentStatus;
  timestamp: string;
  totalDurationMs: number;
  modelCalls: number;
  spans: AgentSpan[];
  edges: TraceEdgeSpec[];
}

const WORKFLOW_TRACES: Record<string, WorkflowRunTrace> = {
  "research-run-1": {
    id: "research-run-1",
    workflowName: "Research Agent Workflow",
    runLabel: "run_84a1 · Completed",
    status: "completed",
    timestamp: "2026-12-14 22:50:14 UTC",
    totalDurationMs: 4320,
    modelCalls: 6,
    spans: [
      {
        id: "planner",
        name: "Planner Agent",
        role: "Decompose query into parallel tasks",
        model: "gpt-4o-mini",
        provider: "OpenAI",
        status: "completed",
        inputTokens: 900,
        outputTokens: 300,
        costUsd: 0.004,
        startMs: 0,
        durationMs: 620,
        startedAt: "22:50:14.000",
        endedAt: "22:50:14.620",
        parentSpan: null,
        childSpans: ["search", "retrieval"],
        retries: 0,
        error: null,
        x: 240,
        y: 20,
      },
      {
        id: "search",
        name: "Search Agent",
        role: "Parallel web & index lookup",
        model: "gemini-2.5-flash",
        provider: "Google",
        status: "completed",
        inputTokens: 2900,
        outputTokens: 900,
        costUsd: 0.012,
        startMs: 620,
        durationMs: 1180,
        startedAt: "22:50:14.620",
        endedAt: "22:50:15.800",
        parentSpan: "planner",
        childSpans: ["verify"],
        retries: 0,
        error: null,
        x: 60,
        y: 170,
      },
      {
        id: "retrieval",
        name: "Retrieval Agent",
        role: "Vector store chunk synthesis",
        model: "claude-3-7-sonnet",
        provider: "Anthropic",
        status: "completed",
        inputTokens: 7100,
        outputTokens: 1400,
        costUsd: 0.026,
        startMs: 620,
        durationMs: 1840,
        startedAt: "22:50:14.620",
        endedAt: "22:50:16.460",
        parentSpan: "planner",
        childSpans: ["verify"],
        retries: 1,
        error: null,
        x: 410,
        y: 170,
      },
      {
        id: "verify",
        name: "Verification Agent",
        role: "Cross-check factual consistency",
        model: "gpt-4o",
        provider: "OpenAI",
        status: "completed",
        inputTokens: 1650,
        outputTokens: 450,
        costUsd: 0.008,
        startMs: 2460,
        durationMs: 890,
        startedAt: "22:50:16.460",
        endedAt: "22:50:17.350",
        parentSpan: "retrieval",
        childSpans: ["report"],
        retries: 0,
        error: null,
        x: 240,
        y: 320,
      },
      {
        id: "report",
        name: "Report Agent",
        role: "Synthesize final structured brief",
        model: "claude-3-7-sonnet",
        provider: "Anthropic",
        status: "completed",
        inputTokens: 3100,
        outputTokens: 1100,
        costUsd: 0.018,
        startMs: 3350,
        durationMs: 970,
        startedAt: "22:50:17.350",
        endedAt: "22:50:18.320",
        parentSpan: "verify",
        childSpans: [],
        retries: 0,
        error: null,
        x: 240,
        y: 465,
      },
    ],
    edges: [
      { id: "e1", source: "planner", target: "search", label: "parallel" },
      { id: "e2", source: "planner", target: "retrieval", label: "parallel (retry×1)" },
      { id: "e3", source: "search", target: "verify" },
      { id: "e4", source: "retrieval", target: "verify" },
      { id: "e5", source: "verify", target: "report", label: "passed" },
    ],
  },
  "research-run-2": {
    id: "research-run-2",
    workflowName: "Research Agent Workflow",
    runLabel: "run_84a0 · Failed Step",
    status: "failed",
    timestamp: "2026-12-14 21:18:02 UTC",
    totalDurationMs: 3180,
    modelCalls: 4,
    spans: [
      {
        id: "planner",
        name: "Planner Agent",
        role: "Decompose query into tasks",
        model: "gpt-4o-mini",
        provider: "OpenAI",
        status: "completed",
        inputTokens: 820,
        outputTokens: 260,
        costUsd: 0.003,
        startMs: 0,
        durationMs: 540,
        startedAt: "21:18:02.000",
        endedAt: "21:18:02.540",
        parentSpan: null,
        childSpans: ["retrieval"],
        retries: 0,
        error: null,
        x: 240,
        y: 30,
      },
      {
        id: "retrieval",
        name: "Retrieval Agent",
        role: "Vector store chunk synthesis",
        model: "claude-3-7-sonnet",
        provider: "Anthropic",
        status: "failed",
        inputTokens: 5400,
        outputTokens: 0,
        costUsd: 0.016,
        startMs: 540,
        durationMs: 2100,
        startedAt: "21:18:02.540",
        endedAt: "21:18:04.640",
        parentSpan: "planner",
        childSpans: ["fallback"],
        retries: 2,
        error: "HTTP 429 Upstream rate limit exceeded after 2 retries.",
        x: 240,
        y: 185,
      },
      {
        id: "fallback",
        name: "Fallback Handler",
        role: "Conditional error recovery",
        model: "llama-3.3-70b-versatile",
        provider: "Groq",
        status: "running",
        inputTokens: 640,
        outputTokens: 180,
        costUsd: 0.001,
        startMs: 2640,
        durationMs: 540,
        startedAt: "21:18:04.640",
        endedAt: "21:18:05.180",
        parentSpan: "retrieval",
        childSpans: [],
        retries: 0,
        error: null,
        x: 240,
        y: 345,
      },
    ],
    edges: [
      { id: "f1", source: "planner", target: "retrieval" },
      { id: "f2", source: "retrieval", target: "fallback", label: "on_error (retry×2)" },
    ],
  },
};

interface AgentNodeData extends Record<string, unknown> {
  span: AgentSpan;
  selected: boolean;
}

function AgentFlowNode({ data }: NodeProps<Node<AgentNodeData>>) {
  const { span, selected } = data;
  const statusColor =
    span.status === "completed"
      ? "#C4F765"
      : span.status === "running"
        ? "#EAB54E"
        : "#EF6464";

  return (
    <div
      className={`w-56 rounded-md border bg-[#17191C] px-3 py-2.5 text-left transition-colors ${
        selected ? "border-[#C4F765]" : "border-[#2B2E33] hover:border-[#3B3F46]"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2 !w-2 !border-[#2B2E33] !bg-[#9CA3AF]"
      />

      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold text-[#F4F5F6]">
          {span.name}
        </span>
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: statusColor }}
          title={span.status}
        />
      </div>

      <p className="mt-0.5 truncate font-mono text-[10px] text-[#959DA9]">
        {span.model}
      </p>

      <div className="mt-2 flex items-center justify-between border-t border-[#2B2E33] pt-1.5 font-mono text-[11px] tabular-nums">
        <span className="text-[#9CA3AF]">
          {(span.inputTokens + span.outputTokens).toLocaleString()} tok
        </span>
        <span className="text-[#C4F765]">${span.costUsd.toFixed(3)}</span>
        <span className="text-[#959DA9]">{span.durationMs}ms</span>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-[#2B2E33] !bg-[#9CA3AF]"
      />
    </div>
  );
}

const NODE_TYPES = { agentNode: AgentFlowNode };

export function AgentsPage() {
  const [traceId, setTraceId] = useState<string>("research-run-1");
  const [selectedSpanId, setSelectedSpanId] = useState<string>("retrieval");
  const [statusFilter, setStatusFilter] = useState<"all" | AgentStatus>("all");
  const [fullscreen, setFullscreen] = useState(false);

  const trace = WORKFLOW_TRACES[traceId];

  useEffect(() => {
    setSelectedSpanId(trace.spans[0]?.id ?? "");
  }, [traceId, trace.spans]);

  const selectedSpan =
    trace.spans.find((s) => s.id === selectedSpanId) ?? trace.spans[0];

  const summary = useMemo(() => {
    const totalTokens = trace.spans.reduce(
      (s, sp) => s + sp.inputTokens + sp.outputTokens,
      0
    );
    const totalCost = trace.spans.reduce((s, sp) => s + sp.costUsd, 0);
    const retries = trace.spans.reduce((s, sp) => s + sp.retries, 0);
    const failed = trace.spans.filter((sp) => sp.status === "failed").length;
    const mostExpensive = [...trace.spans].sort((a, b) => b.costUsd - a.costUsd)[0];
    return {
      totalTokens,
      totalCost,
      retries,
      failed,
      mostExpensive,
    };
  }, [trace]);

  const flowNodes: Node<AgentNodeData>[] = useMemo(
    () =>
      trace.spans.map((sp) => ({
        id: sp.id,
        type: "agentNode",
        position: { x: sp.x, y: sp.y },
        data: { span: sp, selected: sp.id === selectedSpan?.id },
      })),
    [trace.spans, selectedSpan]
  );

  const flowEdges: Edge[] = useMemo(
    () =>
      trace.edges.map((ed) => ({
        id: ed.id,
        source: ed.source,
        target: ed.target,
        label: ed.label,
        type: "smoothstep",
        labelStyle: { fill: "#9CA3AF", fontSize: 10, fontFamily: "Geist Mono" },
        labelBgStyle: { fill: "#0C0D0F" },
        style: { stroke: "#4B5563", strokeWidth: 1.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#9CA3AF" },
      })),
    [trace.edges]
  );

  const exportTrace = () => {
    const blob = new Blob([JSON.stringify(trace, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `toknix-trace-${trace.id}.json`;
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
              Agent Workflow Tracker
            </h1>
            <Badge variant="muted">Sample Trace (Illustrative)</Badge>
            <Badge
              variant={
                trace.status === "completed"
                  ? "lime"
                  : trace.status === "running"
                    ? "warning"
                    : "error"
              }
            >
              {trace.status}
            </Badge>
          </div>
          <p className="mt-1 font-mono text-xs text-[#959DA9]">
            {trace.timestamp}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={trace.workflowName}
            onChange={() => {}}
            aria-label="Workflow selector"
            className="w-48 py-1.5 text-xs"
          >
            <option value="Research Agent Workflow">Research Agent Workflow</option>
          </Select>

          <Select
            value={traceId}
            onChange={(e) => setTraceId(e.target.value)}
            aria-label="Run selector"
            className="w-48 py-1.5 font-mono text-xs"
          >
            {Object.values(WORKFLOW_TRACES).map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.runLabel}
              </option>
            ))}
          </Select>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelectedSpanId(trace.spans[0]?.id ?? "")}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <Button variant="secondary" size="sm" onClick={exportTrace}>
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
        </div>
      </div>

      {/* Workflow Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {[
          { label: "Total tokens", value: summary.totalTokens.toLocaleString() },
          { label: "Calculated cost", value: `$${summary.totalCost.toFixed(3)}`, lime: true },
          { label: "Total latency", value: `${(trace.totalDurationMs / 1000).toFixed(2)}s` },
          { label: "Agents", value: String(trace.spans.length) },
          { label: "Model calls", value: String(trace.modelCalls) },
          { label: "Retries", value: String(summary.retries) },
          { label: "Failed steps", value: String(summary.failed), err: summary.failed > 0 },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <p className="text-[11px] text-[#9CA3AF]">{item.label}</p>
            <p
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                item.err
                  ? "text-[#EF6464]"
                  : item.lime
                    ? "text-[#C4F765]"
                    : "text-[#F4F5F6]"
              }`}
            >
              {item.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Main Workflow Canvas (React Flow) + Agent Inspection Side Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card
          className={
            fullscreen
              ? "fixed inset-4 z-50 flex flex-col"
              : "lg:col-span-7 flex flex-col"
          }
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#C4F765]" />
              Execution DAG (React Flow)
            </CardTitle>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setFullscreen((v) => !v)}
            >
              {fullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" /> Exit
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" /> Fullscreen
                </>
              )}
            </Button>
          </CardHeader>
          <div className={fullscreen ? "flex-1 bg-[#0C0D0F]" : "h-[540px] bg-[#0C0D0F]"}>
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={NODE_TYPES}
              onNodeClick={(_, node) => setSelectedSpanId(node.id)}
              fitView
              proOptions={{ hideAttribution: true }}
            >
              <Background color="#2B2E33" gap={18} size={1} />
              <Controls className="!border-[#2B2E33] !bg-[#17191C] [&>button]:!border-[#2B2E33] [&>button]:!bg-[#17191C] [&>button]:!text-[#F4F5F6]" />
            </ReactFlow>
          </div>
        </Card>

        {/* Agent Inspection Panel */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Agent inspection</CardTitle>
            {selectedSpan && (
              <Badge
                variant={
                  selectedSpan.status === "completed"
                    ? "lime"
                    : selectedSpan.status === "running"
                      ? "warning"
                      : "error"
                }
              >
                {selectedSpan.status}
              </Badge>
            )}
          </CardHeader>
          {selectedSpan && (
            <CardContent className="space-y-4 text-xs">
              <div>
                <p className="text-sm font-semibold text-[#F4F5F6]">
                  {selectedSpan.name}
                </p>
                <p className="mt-0.5 text-[#9CA3AF]">{selectedSpan.role}</p>
              </div>

              {selectedSpan.error && (
                <div className="flex items-start gap-2 rounded-md border border-[#EF6464]/40 bg-[#EF6464]/10 p-3 text-[#EF6464]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{selectedSpan.error}</span>
                </div>
              )}

              <div className="divide-y divide-[#2B2E33] rounded-md border border-[#2B2E33] bg-[#0C0D0F]">
                {[
                  ["Span ID", selectedSpan.id],
                  ["Provider / Model", `${selectedSpan.provider} · ${selectedSpan.model}`],
                  ["Input Tokens", selectedSpan.inputTokens.toLocaleString()],
                  ["Output Tokens", selectedSpan.outputTokens.toLocaleString()],
                  ["Calculated Cost", `$${selectedSpan.costUsd.toFixed(4)}`],
                  ["Start -> End", `${selectedSpan.startedAt} -> ${selectedSpan.endedAt}`],
                  ["Duration", `${selectedSpan.durationMs} ms`],
                  ["Parent Span", selectedSpan.parentSpan ?? "root"],
                  ["Child Spans", selectedSpan.childSpans.join(", ") || "none"],
                  ["Retry Count", String(selectedSpan.retries)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 px-3 py-2">
                    <span className="text-[#9CA3AF]">{k}</span>
                    <span className="text-right font-mono text-[#F4F5F6]">
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Waterfall Execution Timeline + Cost Analysis */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Waterfall Trace */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-wrap">
            <div className="flex items-center gap-3">
              <CardTitle>Execution timeline (waterfall)</CardTitle>
              <span className="font-mono text-xs text-[#959DA9]">
                {trace.totalDurationMs} ms total
              </span>
            </div>
            <div className="inline-flex rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-0.5">
              {(["all", "completed", "running", "failed"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`rounded px-2 py-0.5 text-[11px] capitalize transition-colors ${
                    statusFilter === st
                      ? "bg-[#1E2024] font-medium text-[#C4F765]"
                      : "text-[#9CA3AF] hover:text-[#F4F5F6]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {trace.spans
              .filter((sp) => statusFilter === "all" || sp.status === statusFilter)
              .map((sp) => {
              const leftPct = (sp.startMs / trace.totalDurationMs) * 100;
              const widthPct = Math.max(
                3,
                (sp.durationMs / trace.totalDurationMs) * 100
              );
              const barColor =
                sp.status === "completed"
                  ? "#C4F765"
                  : sp.status === "running"
                    ? "#EAB54E"
                    : "#EF6464";

              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSelectedSpanId(sp.id)}
                  className="block w-full text-left"
                >
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-[#F4F5F6]">
                      {sp.name}
                    </span>
                    <span className="font-mono tabular-nums text-[#9CA3AF]">
                      +{sp.startMs}ms · {sp.durationMs}ms
                    </span>
                  </div>
                  <div className="relative h-2.5 w-full rounded-sm bg-[#0C0D0F] border border-[#2B2E33]">
                    <div
                      className="tx-bar absolute top-0 h-full"
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Cost & Bottleneck Analysis */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Workflow cost &amp; bottleneck analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {summary.mostExpensive && (
              <div className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[#9CA3AF]">Most expensive agent</span>
                  <Badge variant="lime">
                    ${summary.mostExpensive.costUsd.toFixed(3)}
                  </Badge>
                </div>
                <p className="mt-1 font-medium text-[#F4F5F6]">
                  {summary.mostExpensive.name} (
                  {(
                    ((summary.mostExpensive.inputTokens +
                      summary.mostExpensive.outputTokens) /
                      summary.totalTokens) *
                    100
                  ).toFixed(1)}
                  % of tokens)
                </p>
              </div>
            )}

            <div className="space-y-2">
              {trace.spans.map((sp) => {
                const tokPct =
                  ((sp.inputTokens + sp.outputTokens) / summary.totalTokens) * 100;
                return (
                  <div
                    key={sp.id}
                    className="flex items-center justify-between rounded-md border border-[#2B2E33] bg-[#0C0D0F] px-3 py-2 font-mono"
                  >
                    <span className="font-sans text-[#F4F5F6]">{sp.name}</span>
                    <span className="text-[#9CA3AF]">
                      {tokPct.toFixed(0)}% tok · ${sp.costUsd.toFixed(3)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 text-[#9CA3AF]">
              <strong className="text-[#F4F5F6]">Optimization note:</strong>{" "}
              {summary.retries > 0
                ? `Detected ${summary.retries} retry attempt(s); caching upstream retrieval chunks or adding exponential backoff avoids duplicate input token billing.`
                : "Consolidating retrieval context chunks can reduce downstream verification tokens."}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
