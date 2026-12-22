import { chartGrid, chartMargin, chartTooltip, money, moneyTick, xAxis, yAxis } from "../components/ui/chart";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  Edit3,
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Input, Select } from "../components/ui/Input";

interface ProjectBudget {
  id: string;
  project: string;
  allocated: number;
  spent: number;
}

interface AlertEvent {
  id: string;
  channel: "In-App" | "Email" | "Webhook";
  project: string;
  threshold: string;
  timestamp: string;
  acknowledged: boolean;
}

const INITIAL_BUDGETS: ProjectBudget[] = [
  { id: "b1", project: "PlacementAssist", allocated: 40.0, spent: 34.8 },
  { id: "b2", project: "StudyMate AI", allocated: 30.0, spent: 21.4 },
  { id: "b3", project: "Research Agent", allocated: 20.0, spent: 16.5 },
  { id: "b4", project: "Development", allocated: 10.0, spent: 11.2 },
];

const INITIAL_ALERTS: AlertEvent[] = [
  { id: "al1", channel: "In-App", project: "Development", threshold: "100%", timestamp: "2026-12-14 19:12", acknowledged: false },
  { id: "al2", channel: "In-App", project: "PlacementAssist", threshold: "80%", timestamp: "2026-12-13 14:40", acknowledged: true },
  { id: "al3", channel: "In-App", project: "Research Agent", threshold: "80%", timestamp: "2026-12-12 09:05", acknowledged: false },
  { id: "al4", channel: "In-App", project: "StudyMate AI", threshold: "50%", timestamp: "2026-12-09 21:18", acknowledged: true },
];

function CircularGauge({
  pct,
  color,
}: {
  pct: number;
  color: string;
}) {
  const clamped = Math.min(100, Math.max(0, pct));
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative flex h-28 w-28 items-center justify-center shrink-0">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="#2B2E33"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="butt"
          className="transition-[stroke-dashoffset,stroke] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]"
        />
      </svg>
      <span className="absolute font-mono text-base font-semibold tabular-nums text-[#F4F5F6]">
        {pct.toFixed(1)}%
      </span>
    </div>
  );
}

export function BudgetsPage() {
  const [budgets, setBudgets] = useState<ProjectBudget[]>(INITIAL_BUDGETS);
  const [selectedProject, setSelectedProject] = useState("All");
  const [period, setPeriod] = useState("Dec 2026");
  const [thresholds, setThresholds] = useState<Record<number, boolean>>({
    50: true,
    80: true,
    90: true,
    100: true,
  });
  const [channels, setChannels] = useState({
    inApp: true,
    email: false,
    webhook: false,
  });
  const [alerts, setAlerts] = useState<AlertEvent[]>(INITIAL_ALERTS);
  const [budgetStatusFilter, setBudgetStatusFilter] = useState<
    "All" | "Healthy" | "Approaching" | "Exceeded"
  >("All");
  const [alertAckFilter, setAlertAckFilter] = useState<
    "All" | "Unacknowledged" | "Acknowledged"
  >("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formProject, setFormProject] = useState("");
  const [formAllocated, setFormAllocated] = useState(50);

  const daysElapsed = 14;
  const daysTotal = 31;
  const daysRemaining = daysTotal - daysElapsed;

  const activeSummary = useMemo(() => {
    const scope =
      selectedProject === "All"
        ? budgets
        : budgets.filter((b) => b.project === selectedProject);
    const allocated = scope.reduce((s, b) => s + b.allocated, 0);
    const spent = scope.reduce((s, b) => s + b.spent, 0);
    const remaining = allocated - spent;
    const pct = allocated > 0 ? (spent / allocated) * 100 : 0;

    const dailyBurn = spent / daysElapsed;
    const projectedEom = dailyBurn * daysTotal;
    const daysToExhaustion =
      dailyBurn > 0 && remaining > 0 ? Math.ceil(remaining / dailyBurn) : null;

    let statusColor = "#C4F765";
    let statusLabel = "Healthy";
    if (pct >= 100) {
      statusColor = "#EF6464";
      statusLabel = "Exceeded";
    } else if (pct >= 80) {
      statusColor = "#EAB54E";
      statusLabel = "Approaching limit";
    }

    return {
      allocated,
      spent,
      remaining,
      pct,
      projectedEom,
      daysToExhaustion,
      statusColor,
      statusLabel,
    };
  }, [budgets, selectedProject]);

  const forecastSeries = useMemo(() => {
    const dailyBurn = activeSummary.spent / daysElapsed;
    return [1, 5, 10, 14, 20, 25, 31].map((day) => ({
      day: `Dec ${day}`,
      actual: day <= daysElapsed ? Number((dailyBurn * day).toFixed(2)) : null,
      projected: day >= daysElapsed ? Number((dailyBurn * day).toFixed(2)) : null,
      budget: Number(activeSummary.allocated.toFixed(2)),
    }));
  }, [activeSummary]);

  const openCreate = () => {
    setEditingId(null);
    setFormProject("");
    setFormAllocated(50);
    setModalOpen(true);
  };

  const openEdit = (b: ProjectBudget) => {
    setEditingId(b.id);
    setFormProject(b.project);
    setFormAllocated(b.allocated);
    setModalOpen(true);
  };

  const saveBudget = () => {
    if (!formProject.trim() || formAllocated <= 0) return;
    if (editingId) {
      setBudgets((prev) =>
        prev.map((b) =>
          b.id === editingId
            ? { ...b, project: formProject.trim(), allocated: formAllocated }
            : b
        )
      );
    } else {
      setBudgets((prev) => [
        ...prev,
        {
          id: `b${Date.now()}`,
          project: formProject.trim(),
          allocated: formAllocated,
          spent: 0,
        },
      ]);
    }
    setModalOpen(false);
  };

  const ackAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
              Budget Management
            </h1>
            <Badge variant="muted">Illustrative Preview</Badge>
          </div>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Track allocated AI spend limits, burn-rate forecasts, and threshold alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            aria-label="Select project"
            className="w-44 py-1.5 text-xs"
          >
            <option value="All">All projects</option>
            {budgets.map((b) => (
              <option key={b.id} value={b.project}>
                {b.project}
              </option>
            ))}
          </Select>

          <Select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Billing period"
            className="w-32 py-1.5 text-xs font-mono"
          >
            <option value="Dec 2026">Dec 2026</option>
            <option value="Nov 2026">Nov 2026</option>
            <option value="Q4 2026">Q4 2026</option>
          </Select>

          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            Create Budget
          </Button>
        </div>
      </div>

      {/* Non-blocking disclaimer */}
      <div className="flex items-start gap-2.5 rounded-md border border-[#2B2E33] bg-[#17191C] px-4 py-3 text-xs text-[#9CA3AF]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EAB54E]" />
        <span>
          <strong className="text-[#F4F5F6]">Monitoring only:</strong> Budget alerts notify your team when thresholds are crossed; they do not automatically block LLM provider requests or stop upstream billing unless a request-blocking proxy is configured.
        </span>
      </div>

      {/* Primary Budget Section + Forecast */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>
              {selectedProject === "All" ? "Workspace budget" : selectedProject} ({period})
            </CardTitle>
            <Badge
              variant={
                activeSummary.pct >= 100
                  ? "error"
                  : activeSummary.pct >= 80
                    ? "warning"
                    : "lime"
              }
            >
              {activeSummary.statusLabel}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-5">
              <CircularGauge
                pct={activeSummary.pct}
                color={activeSummary.statusColor}
              />
              <div className="space-y-1">
                <p className="text-xs text-[#9CA3AF]">Current expenditure</p>
                <p className="font-mono text-3xl font-semibold tabular-nums text-[#F4F5F6]">
                  ${activeSummary.spent.toFixed(2)}
                </p>
                <p className="font-mono text-xs text-[#959DA9]">
                  of ${activeSummary.allocated.toFixed(2)} allocated
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3">
                <p className="text-[11px] text-[#9CA3AF]">Remaining</p>
                <p
                  className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                    activeSummary.remaining < 0
                      ? "text-[#EF6464]"
                      : "text-[#C4F765]"
                  }`}
                >
                  ${activeSummary.remaining.toFixed(2)}
                </p>
              </div>
              <div className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3">
                <p className="text-[11px] text-[#9CA3AF]">Days left</p>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#F4F5F6]">
                  {daysRemaining}d
                </p>
              </div>
              <div className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3">
                <p className="text-[11px] text-[#9CA3AF]">Projected EOM</p>
                <p
                  className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                    activeSummary.projectedEom > activeSummary.allocated
                      ? "text-[#EAB54E]"
                      : "text-[#F4F5F6]"
                  }`}
                >
                  ${activeSummary.projectedEom.toFixed(2)}
                </p>
              </div>
            </div>

            {activeSummary.projectedEom > activeSummary.allocated && (
              <div className="flex items-center gap-2 rounded-md border border-[#EAB54E]/35 bg-[#EAB54E]/10 px-3 py-2 text-xs text-[#EAB54E]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {activeSummary.daysToExhaustion !== null
                    ? `At current burn rate, allocated budget exhausts in ~${activeSummary.daysToExhaustion} day(s).`
                    : "Budget already exceeded for this period."}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cumulative Spend vs Budget Forecast Chart */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Cumulative spend vs budget limit</CardTitle>
            <div className="flex items-center gap-3 text-xs text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#C4F765]" />
                Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#9CA3AF]" />
                Forecast
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart margin={chartMargin} data={forecastSeries}>
                  <CartesianGrid {...chartGrid} />
                  <XAxis {...xAxis} dataKey="day" />
                  <YAxis {...yAxis} tickFormatter={moneyTick} />
                  <Tooltip {...chartTooltip}
                    formatter={val => money(Number(val))}
                  />
                  <ReferenceLine
                    ifOverflow="extendDomain"
                    y={activeSummary.allocated}
                    stroke="#EF6464"
                    strokeDasharray="4 4"
                    label={{
                      value: `Cap $${activeSummary.allocated.toFixed(0)}`,
                      fill: "#EF6464",
                      fontSize: 11,
                      position: "insideTopRight",
                    }}
                  />
                  <Line
                    isAnimationActive={false}
                    type="linear"
                    dataKey="projected"
                    stroke="#B6BFCB"
                    strokeDasharray="4 4"
                    strokeWidth={1.75}
                    dot={false}
                    name="Forecast"
                  />
                  <Line
                    isAnimationActive={false}
                    type="linear"
                    dataKey="actual"
                    stroke="#C4F765"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "#C4F765" }}
                    connectNulls={false}
                    name="Actual"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Threshold Management + Notification Channels */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#C4F765]" />
            Alert thresholds &amp; notification preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:col-span-7">
            {[50, 80, 90, 100].map((pct) => {
              const enabled = thresholds[pct];
              const reached = activeSummary.pct >= pct;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() =>
                    setThresholds((prev) => ({ ...prev, [pct]: !prev[pct] }))
                  }
                  className={`rounded-md border p-3 text-left transition-colors ${
                    enabled
                      ? "border-[#C4F765]/40 bg-[#1E2024]"
                      : "border-[#2B2E33] bg-[#0C0D0F] opacity-65"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-base font-semibold text-[#F4F5F6]">
                      {pct}%
                    </span>
                    <Badge
                      variant={
                        pct === 100 && reached
                          ? "error"
                          : reached
                            ? "warning"
                            : "muted"
                      }
                    >
                      {reached ? "Triggered" : enabled ? "Armed" : "Off"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-[#959DA9]">
                    {enabled ? "Click to mute" : "Click to enable"}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 lg:col-span-5">
            <p className="text-xs font-medium text-[#F4F5F6]">Delivery channels</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setChannels((c) => ({ ...c, inApp: !c.inApp }))
                }
                className={`rounded-md border px-2.5 py-1 text-xs ${
                  channels.inApp
                    ? "border-[#C4F765]/50 bg-[#1E2024] text-[#C4F765]"
                    : "border-[#2B2E33] text-[#959DA9]"
                }`}
              >
                In-App ({channels.inApp ? "On" : "Off"})
              </button>
              <span className="rounded-md border border-[#2B2E33] bg-[#17191C] px-2.5 py-1 text-xs text-[#959DA9]">
                Email (Requires Phase 2 SMTP)
              </span>
              <span className="rounded-md border border-[#2B2E33] bg-[#17191C] px-2.5 py-1 text-xs text-[#959DA9]">
                Webhook (Requires Phase 2)
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Project Budget Table & Alert History */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Project budgets</CardTitle>
            <div className="inline-flex rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-0.5">
              {(["All", "Healthy", "Approaching", "Exceeded"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setBudgetStatusFilter(st)}
                  className={`rounded px-2 py-0.5 text-[11px] transition-colors ${
                    budgetStatusFilter === st
                      ? "bg-[#1E2024] font-medium text-[#C4F765]"
                      : "text-[#9CA3AF] hover:text-[#F4F5F6]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">Project</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Allocated</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Spent</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Remaining</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Util %</th>
                  <th className="px-3.5 py-2.5 font-medium">Status</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2E33]">
                {budgets
                  .filter((b) => {
                    const util = (b.spent / b.allocated) * 100;
                    const lbl =
                      util >= 100
                        ? "Exceeded"
                        : util >= 80
                          ? "Approaching"
                          : "Healthy";
                    return (
                      budgetStatusFilter === "All" || lbl === budgetStatusFilter
                    );
                  })
                  .map((b) => {
                  const rem = b.allocated - b.spent;
                  const util = (b.spent / b.allocated) * 100;
                  const variant =
                    util >= 100 ? "error" : util >= 80 ? "warning" : "lime";
                  const label =
                    util >= 100 ? "Exceeded" : util >= 80 ? "Approaching" : "Healthy";
                  return (
                    <tr key={b.id} className="hover:bg-[#1E2024]/60">
                      <td className="px-3.5 py-2.5 font-medium text-[#F4F5F6]">
                        {b.project}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#9CA3AF]">
                        ${b.allocated.toFixed(2)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#F4F5F6]">
                        ${b.spent.toFixed(2)}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono tabular-nums ${
                          rem < 0 ? "text-[#EF6464]" : "text-[#9CA3AF]"
                        }`}
                      >
                        ${rem.toFixed(2)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#F4F5F6]">
                        {util.toFixed(1)}%
                      </td>
                      <td className="px-3.5 py-2.5">
                        <Badge variant={variant}>{label}</Badge>
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          onClick={() => openEdit(b)}
                          aria-label={`Edit ${b.project} budget`}
                          className="rounded p-1 text-[#9CA3AF] hover:bg-[#1E2024] hover:text-[#F4F5F6]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Alert history</CardTitle>
            <div className="inline-flex rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-0.5">
              {(["All", "Unacknowledged", "Acknowledged"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setAlertAckFilter(f)}
                  className={`rounded px-2 py-0.5 text-[11px] transition-colors ${
                    alertAckFilter === f
                      ? "bg-[#1E2024] font-medium text-[#C4F765]"
                      : "text-[#9CA3AF] hover:text-[#F4F5F6]"
                  }`}
                >
                  {f === "Unacknowledged" ? "Open" : f === "Acknowledged" ? "Ack" : "All"}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {alerts
              .filter((al) => {
                if (alertAckFilter === "Unacknowledged") return !al.acknowledged;
                if (alertAckFilter === "Acknowledged") return al.acknowledged;
                return true;
              })
              .map((al) => (
              <div
                key={al.id}
                className="flex items-center justify-between gap-3 rounded-md border border-[#2B2E33] bg-[#0C0D0F] px-3 py-2.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={al.threshold === "100%" ? "error" : "warning"}
                    >
                      {al.threshold}
                    </Badge>
                    <span className="font-medium text-[#F4F5F6]">
                      {al.project}
                    </span>
                    <span className="text-[#959DA9]">· {al.channel}</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#959DA9]">
                    {al.timestamp}
                  </p>
                </div>

                {al.acknowledged ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#4ADE80]">
                    <Check className="h-3 w-3" /> Ack
                  </span>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => ackAlert(al.id)}
                  >
                    Acknowledge
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Create / Edit Budget Modal */}
      {modalOpen && (
        <div className="tx-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <Card className="tx-modal-enter w-full max-w-md">
            <CardHeader>
              <CardTitle>
                {editingId ? "Edit project budget" : "Create project budget"}
              </CardTitle>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-[#9CA3AF] hover:text-[#F4F5F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs text-[#9CA3AF]">
                  Project name
                </label>
                <Input
                  value={formProject}
                  onChange={(e) => setFormProject(e.target.value)}
                  placeholder="e.g. Support Copilot"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#9CA3AF]">
                  Allocated monthly limit (USD)
                </label>
                <Input
                  type="number"
                  min={1}
                  value={formAllocated}
                  onChange={(e) => setFormAllocated(Number(e.target.value) || 0)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveBudget}>Save Budget</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
