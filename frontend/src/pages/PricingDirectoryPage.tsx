import { useMemo, useState } from "react";
import { ExternalLink, Layers, Search } from "lucide-react";
import { ProviderLogo } from "../components/ProviderLogo";
import { Badge } from "../components/ui/Badge";
import { Card, CardContent } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Input, Select } from "../components/ui/Input";
import type { ModelInfo } from "../services/api";

export function PricingDirectoryPage({
  initialSearch = "",
  models,
  registryVersion,
}: {
  initialSearch?: string;
  models: ModelInfo[];
  registryVersion: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [provider, setProvider] = useState("All");

  const providers = useMemo(
    () => ["All", ...Array.from(new Set(models.map((m) => m.provider)))],
    [models]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return models.filter((m) => {
      if (provider !== "All" && m.provider !== provider) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.provider.toLowerCase().includes(q) &&
        !m.family.toLowerCase().includes(q) &&
        !m.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [models, search, provider]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
              Model Pricing Directory
            </h1>
            {registryVersion && (
              <Badge variant="lime">Version {registryVersion}</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Centralized, versioned pricing registry across all 10 AI providers with billing rules and verification dates.
          </p>
        </div>
        <Badge variant="muted">
          <Layers className="h-3 w-3" />
          {filtered.length} of {models.length} models
        </Badge>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#959DA9]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search model, family, or ID..."
              className="pl-8 text-xs"
            />
          </div>
          <Select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            aria-label="Filter by provider"
            className="w-48 text-xs"
          >
            {providers.map((p) => (
              <option key={p} value={p}>
                Provider: {p}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching models in registry"
          description="Try clearing your search or selecting All providers."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Provider / Model</th>
                  <th className="px-4 py-2.5 font-medium">Family</th>
                  <th className="px-4 py-2.5 font-medium text-right">Context</th>
                  <th className="px-4 py-2.5 font-medium text-right">Input / 1M</th>
                  <th className="px-4 py-2.5 font-medium text-right">Cached / 1M</th>
                  <th className="px-4 py-2.5 font-medium text-right">Output / 1M</th>
                  <th className="px-4 py-2.5 font-medium">Billing Rules &amp; Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2E33]">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-[#1E2024]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ProviderLogo provider={m.provider} size="sm" />
                        <div>
                          <p className="font-medium text-[#F4F5F6]">{m.name}</p>
                          <p className="font-mono text-[11px] text-[#959DA9]">
                            {m.id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#9CA3AF]">{m.family}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#F4F5F6]">
                      {(m.context_window / 1000).toFixed(0)}K
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#C4F765]">
                      ${m.input_per_1m.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                      {m.cached_input_per_1m !== null
                        ? `$${m.cached_input_per_1m}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#F4F5F6]">
                      ${m.output_per_1m.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 max-w-sm text-[#9CA3AF]">
                      <p>{m.billing_rules}</p>
                      <p className="mt-1 font-mono text-[11px] text-[#959DA9]">
                        Verified {m.verified_at} ·{" "}
                        <a
                          href={m.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-[#C4F765] hover:underline"
                        >
                          Official source <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
