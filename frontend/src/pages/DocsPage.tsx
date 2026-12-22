import { BookOpen, Code2, Terminal } from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";

const ENDPOINTS = [
  { method: "GET", path: "/health", desc: "Service health check" },
  { method: "GET", path: "/api/v1/pricing", desc: "Retrieve versioned pricing registry" },
  { method: "GET", path: "/api/v1/models", desc: "List models (optional ?provider= filter)" },
  { method: "GET", path: "/api/v1/providers", desc: "List supported AI providers" },
  { method: "POST", path: "/api/v1/tokens/count", desc: "Tokenize text with token IDs, bytes & encoding comparison" },
  { method: "POST", path: "/api/v1/tokens/analyze", desc: "Analyze prompt sections & generate deduplicated optimization" },
  { method: "POST", path: "/api/v1/cost/estimate", desc: "Estimate request, daily, monthly & annual cost" },
  { method: "POST", path: "/api/v1/models/compare", desc: "Rank models by cost under a shared workload" },
];

export function DocsPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
            Documentation
          </h1>
          <Badge variant="lime">Phase 1 API</Badge>
        </div>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Quick start, architecture overview, REST API reference, and planned Python SDK interface.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#C4F765]" />
              Local development quick start
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-[#9CA3AF]">
            <p>Launch both the FastAPI backend (:8000) and Vite frontend (:5173) in one command:</p>
            <pre className="overflow-x-auto rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 font-mono text-[#C4F765]">
{`# Windows PowerShell (from d:\\TokenMeter)
.\\start.ps1

# Backend only
.\\start.ps1 -BackendOnly`}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#C4F765]" />
              Proposed Python SDK (Phase 3)
            </CardTitle>
            <Badge variant="muted">Planned</Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-[#9CA3AF]">
            <p>Planned instrumentation interface for external Python applications:</p>
            <pre className="overflow-x-auto rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 font-mono text-[#F4F5F6]">
{`from tokenmeter import TokenMeter

meter = TokenMeter(api_key="TOKENMETER_API_KEY", project="PlacementAssist")
meter.track(provider="groq", model="llama-3.3-70b-versatile", input_tokens=1500, output_tokens=500, latency_ms=820)`}
            </pre>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#C4F765]" />
            Implemented REST API v1 endpoints
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
              <tr>
                <th className="px-4 py-2.5 font-medium">Method</th>
                <th className="px-4 py-2.5 font-medium">Endpoint</th>
                <th className="px-4 py-2.5 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B2E33]">
              {ENDPOINTS.map((ep) => (
                <tr key={ep.path} className="hover:bg-[#1E2024]/60">
                  <td className="px-4 py-2.5">
                    <Badge variant={ep.method === "GET" ? "success" : "lime"}>
                      {ep.method}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#F4F5F6]">
                    {ep.path}
                  </td>
                  <td className="px-4 py-2.5 text-[#9CA3AF]">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
