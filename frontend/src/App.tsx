import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Calculator,
  DollarSign,
  FileSearch,
  GitCompare,
  Layers,
  Menu,
  Search,
  Shield,
  X,
} from "lucide-react";
import { Badge } from "./components/ui/Badge";
import { SearchDialog } from "./components/SearchDialog";
import { AgentsPage } from "./pages/AgentsPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { AnalyzerPage } from "./pages/AnalyzerPage";
import { BudgetsPage } from "./pages/BudgetsPage";
import { CalculatorPage } from "./pages/CalculatorPage";
import { ComparisonPage } from "./pages/ComparisonPage";
import { DocsPage } from "./pages/DocsPage";
import { EstimatorPage } from "./pages/EstimatorPage";
import { OverviewPage, PROJECT_ROWS } from "./pages/OverviewPage";
import { PricingDirectoryPage } from "./pages/PricingDirectoryPage";
import { api, type ModelInfo } from "./services/api";

type Tab =
  | "overview"
  | "calculator"
  | "estimator"
  | "comparison"
  | "pricing"
  | "analyzer"
  | "docs"
  | "analytics"
  | "budgets"
  | "agents";

const NAV_ITEMS: { id: Tab; label: string; icon: typeof Activity }[] = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "calculator", label: "Token Calculator", icon: Calculator },
  { id: "estimator", label: "Cost Estimator", icon: DollarSign },
  { id: "comparison", label: "Model Comparison", icon: GitCompare },
  { id: "pricing", label: "Pricing Directory", icon: Layers },
  { id: "analyzer", label: "Prompt Analyzer", icon: FileSearch },
  { id: "analytics", label: "Usage Analytics", icon: Activity },
  { id: "budgets", label: "Budget Management", icon: Shield },
  { id: "agents", label: "Agent Tracker", icon: Bot },
  { id: "docs", label: "Documentation", icon: BookOpen },
];

function currentPage(): Tab {
  return NAV_ITEMS.find(item => item.id === window.location.hash.slice(1))?.id ?? "overview";
}

export default function App() {
  const [tab, setTab] = useState<Tab>(currentPage);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const searchDialog = useRef<HTMLDialogElement>(null);
  const notification = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const closeMenu = useRef<HTMLButtonElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "offline">("loading");

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const reset = () => setMobileNavOpen(false);
    desktop.addEventListener("change", reset);
    return () => desktop.removeEventListener("change", reset);
  }, []);

  useEffect(() => {
    if (mobileNavOpen) {
      closeMenu.current?.focus();
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
        menu.current?.focus();
      };
    }
  }, [mobileNavOpen]);

  useEffect(() => {
    const dismiss = (event: Event) => {
      if (!notification.current?.contains(event.target as Node)) setNotifOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
        setNotifOpen(false);
      }
      if (searchDialog.current && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMobileNavOpen(false);
        setNotifOpen(false);
        searchDialog.current?.showModal();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const [models, setModels] = useState<ModelInfo[]>([]);
  const [registryVersion, setRegistryVersion] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    api
      .getPricing()
      .then((res) => {
        if (!active) return;
        setStatus("ready");
        setModels(res.models);
        setRegistryVersion(res.version);
      })
      .catch(() => { if (active) setStatus("offline"); });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    const restore = () => {
      setTab(currentPage());
      setMobileNavOpen(false);
      setNotifOpen(false);
      setFilter("");
      setError(null);
      searchDialog.current?.close();
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const currentNav = NAV_ITEMS.find((item) => item.id === tab) ?? NAV_ITEMS[0];

  const selectTab = (id: Tab, query = "") => {
    if (id !== tab) {
      const url = new URL(window.location.href);
      url.hash = id === "overview" ? "" : id;
      window.history.pushState(null, "", url);
    }
    setFilter(query);
    setNotifOpen(false);
    window.scrollTo(0, 0);
    setTab(id);
    setError(null);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#0C0D0F] text-[#F4F5F6] flex flex-col md:flex-row">
      <SearchDialog
        dialog={searchDialog}
        pages={NAV_ITEMS}
        projects={PROJECT_ROWS}
        models={models}
        onSelect={(id, query) => selectTab(id as Tab, query)}
      />
      <div
        aria-hidden="true"
        data-open={mobileNavOpen}
        onClick={() => setMobileNavOpen(false)}
        className="tx-scrim fixed inset-0 z-30 bg-black/60 md:hidden"
      />
      <aside
        id="sidebar"
        data-open={mobileNavOpen}
        data-compact={!sidebarOpen}
        className={`tx-sidebar fixed inset-y-0 left-0 z-40 flex w-60 flex-col justify-between overflow-y-auto border-r border-[#2B2E33] bg-[#0C0D0F] ${sidebarOpen ? "" : "md:w-16"}`}
      >
        <div>
          {/* Brand Wordmark */}
          <div className="flex h-14 items-center justify-between border-b border-[#2B2E33] px-4">
            <button aria-label="Toknix overview" title="Toknix" onClick={() => selectTab("overview")} className="flex items-center gap-2.5 overflow-hidden">
              <img
                src="/toknix-logo.svg"
                alt="Toknix logo"
                className="h-7 w-7 shrink-0 rounded-md object-contain"
              />
              {(sidebarOpen || mobileNavOpen) && (
                <span className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
                  toknix<span className="text-[#C4F765]">.</span>
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              ref={closeMenu}
              aria-label="Close navigation"
              className="rounded-md p-3 text-[#9CA3AF] hover:bg-[#1E2024] hover:text-[#F4F5F6] md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="p-2.5" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              const group = ["calculator", "analytics", "docs"].includes(item.id);
              return (
                <div key={item.id}>
                  {group && <hr className="mx-3 my-3 border-[#222428]" />}
                  <button
                    onClick={() => selectTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    aria-label={item.label}
                    title={!sidebarOpen ? item.label : undefined}
                    className="tx-nav flex w-full items-center gap-3 rounded-lg px-3 text-sm"
                  >
                    <Icon strokeWidth={1.75} className="shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                </div>
              );
            })}
          </nav>
        </div>
        <div className="tx-registry border-t border-[#2B2E33] p-5 text-xs" role="status">
          <div className="flex items-center gap-2 text-[#B7BEC8]">
            <span className={`size-2 rounded-full ${status === "ready" ? "bg-[#C4F765]" : status === "offline" ? "bg-[#EAB54E]" : "bg-gray-500"}`} />
            Pricing Registry
          </div>
          <p className="mt-1.5 text-[#9CA3AF]">
            {status === "ready" ? `${models.length} models \u00b7 ${registryVersion}` : status === "offline" ? "Unavailable" : "Connecting..."}
            {status === "offline" && <button className="ml-3 text-[#C4F765]" onClick={() => setAttempt(n => n + 1)}>Retry</button>}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div
        inert={mobileNavOpen}
        className={`flex min-w-0 flex-1 flex-col ${
          sidebarOpen ? "md:ml-60" : "md:ml-16"
        }`}
      >
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-[#2B2E33] bg-[#0C0D0F] px-4 md:px-6">
          <div className="flex items-center gap-3">
            {/* External / Top-bar Burger Toggle */}
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 768) {
                  setMobileNavOpen((v) => !v);
                } else {
                  setSidebarOpen((v) => !v);
                }
              }}
              ref={menu}
              aria-controls="sidebar"
              aria-label="Toggle sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#2B2E33] bg-[#17191C] text-[#9CA3AF] transition-colors hover:border-[#3B3F46] hover:text-[#F4F5F6]"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {/* Breadcrumbs */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-sm font-medium text-[#F4F5F6]">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              aria-label="Search workspace"
              onClick={() => searchDialog.current?.showModal()}
              className="flex h-9 items-center gap-2 rounded-lg border border-[#30343A] bg-[#17191C] px-2.5 text-xs text-[#ABB3BF] hover:border-[#626B76] sm:w-56"
            >
              <Search size={15} />
              <span className="hidden sm:block">Search workspace</span>
              <kbd className="ml-auto hidden rounded border border-[#393D45] px-1.5 text-[11px] sm:block">
                {/Mac/.test(navigator.platform) ? "Cmd" : "Ctrl"} K
              </kbd>
            </button>
            <div className="relative" ref={notification}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-expanded={notifOpen}
                aria-label="Notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#2B2E33] bg-[#17191C] text-[#9CA3AF] transition-colors hover:text-[#F4F5F6]"
              >
                <Bell className="h-4 w-4" strokeWidth={1.75} />
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#C4F765]" />
              </button>

              {notifOpen && (
                <div className="tx-dropdown-enter absolute -right-10 mt-2 w-72 max-w-[90vw] rounded-lg border border-[#2B2E33] bg-[#17191C] p-3 text-xs shadow-lg">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium text-[#F4F5F6]">
                      Notifications
                    </span>
                    <Badge variant="muted">Preview</Badge>
                  </div>
                  <div className="space-y-2 text-[#9CA3AF]">
                    <div className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-2">
                      Budget alert: Monthly spend reached 78.5% of $100 cap.
                    </div>
                    <div className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-2">
                      {status === "ready" ? `Pricing registry synced (${models.length} models).` : `Pricing registry ${status}.` }
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div
              title="Developer Workspace"
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#292B2E] font-mono text-xs font-semibold text-[#F4F5F6]"
            >
              AK
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <div className="mx-auto w-full max-w-[1360px]">
            {error && (
              <div
                role="alert"
                className="mb-4 flex items-center justify-between gap-3 rounded-md border border-[#EF6464]/40 bg-[#17191C] px-4 py-2.5 text-sm text-[#EF6464]"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </span>
                <button
                  onClick={() => setError(null)}
                  className="text-xs text-[#9CA3AF] hover:text-[#F4F5F6]"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div key={tab + filter} className="tx-page-enter">
              {tab === "overview" && <OverviewPage initialSearch={filter} />}
              {tab === "calculator" && (
                <CalculatorPage models={models} onError={setError} />
              )}
              {tab === "estimator" && (
                <EstimatorPage models={models} onError={setError} />
              )}
              {tab === "comparison" && (
                <ComparisonPage
                  models={models}
                  registryVersion={registryVersion}
                  onError={setError}
                />
              )}
              {tab === "pricing" && (
                <PricingDirectoryPage
                  initialSearch={filter}
                  models={models}
                  registryVersion={registryVersion}
                />
              )}
              {tab === "analyzer" && (
                <AnalyzerPage models={models} onError={setError} />
              )}
              {tab === "analytics" && <AnalyticsPage />}
              {tab === "budgets" && <BudgetsPage />}
              {tab === "agents" && <AgentsPage />}
              {tab === "docs" && <DocsPage />}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
