const rawApiBase =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "";

const normalizedRoot = rawApiBase.trim().replace(/\/+$/, "");
const API_BASE = normalizedRoot
  ? normalizedRoot.endsWith("/api/v1")
    ? normalizedRoot
    : `${normalizedRoot}/api/v1`
  : "/api/v1";

export interface ModelInfo {
  id: string;
  provider: string;
  name: string;
  family: string;
  context_window: number;
  input_per_1m: number;
  output_per_1m: number;
  cached_input_per_1m: number | null;
  capabilities: string[];
  billing_rules: string;
  source_url: string;
  verified_at: string;
  category?: string;
  tokenizer?: string;
}

export interface TokenDetail {
  index: number;
  id: number;
  bytes_hex: string;
  bytes_list: number[];
  text: string;
}

export interface TokenizerComparisonItem {
  encoding: string;
  tokens: number;
  vocab_size: number;
  chars_per_token: number;
}

export interface TokenCountResult {
  tokens: number;
  characters: number;
  words: number;
  lines: number;
  chars_per_token: number;
  encoding: string;
  vocab_size: number;
  is_exact?: boolean;
  tokenizer_note?: string;
  token_details: TokenDetail[];
  truncated_details: boolean;
  tokenizer_comparison: TokenizerComparisonItem[];
}

export interface PromptSection {
  index: number;
  label: string;
  tokens: number;
  characters: number;
  preview: string;
  percentage: number;
  is_heavy: boolean;
}

export interface PromptOpportunity {
  category?: string;
  issue?: string;
  suggestion?: string;
  message?: string;
  savings_tokens: number;
}

export interface PromptAnalyzeResult {
  total_tokens: number;
  characters: number;
  words: number;
  chars_per_token: number;
  encoding: string;
  sections: PromptSection[];
  recommendations: string[];
  opportunities?: PromptOpportunity[];
  optimized_prompt: string;
  optimized_tokens: number;
  reduction_pct: number;
}

export interface CostEstimateResult {
  model_id: string;
  provider: string;
  model_name: string;
  input_tokens: number;
  output_tokens: number;
  cached_input_tokens: number;
  requests_per_day: number;
  active_days_per_month: number;
  monthly_tokens: number;
  per_request_usd: number;
  daily_usd: number;
  monthly_usd: number;
  yearly_usd: number;
  billing_rules: string;
  source_url: string;
  verified_at: string;
  cached_supported: boolean;
  breakdown: {
    input_usd: number;
    cached_input_usd: number;
    output_usd: number;
  };
}

export interface ModelCompareItem extends CostEstimateResult {
  context_window: number;
  capabilities: string[];
  input_per_1m: number;
  output_per_1m: number;
  cached_input_per_1m: number | null;
  family: string;
  tokenizer: string;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  getPricing: async (): Promise<{ version: string; models: ModelInfo[] }> => {
    const res = await fetch(`${API_BASE}/pricing`);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  },
  countTokens: (text: string, model?: string, encoding?: string) =>
    postJson<TokenCountResult>("/tokens/count", { text, model, encoding }),
  analyzePrompt: (prompt: string, model?: string, encoding?: string) =>
    postJson<PromptAnalyzeResult>("/tokens/analyze", { prompt, model, encoding }),
  estimateCost: (payload: {
    model_id: string;
    input_tokens: number;
    output_tokens: number;
    requests_per_day: number;
    cached_input_tokens: number;
    active_days_per_month?: number;
    custom_input_per_1m?: number | null;
    custom_output_per_1m?: number | null;
  }) => postJson<CostEstimateResult>("/cost/estimate", payload),
  compareModels: (
    input_tokens: number,
    output_tokens: number,
    requests_per_day = 1,
    active_days_per_month = 30
  ) =>
    postJson<{ results: ModelCompareItem[] }>("/models/compare", {
      input_tokens,
      output_tokens,
      requests_per_day,
      active_days_per_month,
    }),
};
