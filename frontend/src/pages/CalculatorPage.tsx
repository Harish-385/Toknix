import { useRef, useState, type ChangeEvent } from "react";
import {
  Calculator,
  ClipboardPaste,
  Copy,
  Download,
  Hash,
  Info,
  ListOrdered,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Select } from "../components/ui/Input";
import {
  api,
  type ModelInfo,
  type TokenCountResult,
  type TokenDetail,
} from "../services/api";

const EXAMPLES: Record<string, { label: string; text: string }> = {
  english: {
    label: "English",
    text: "Hello world! Tokenization splits text into subword units before LLM inference.",
  },
  tamil: {
    label: "Tamil",
    text: "வணக்கம்! செயற்கை நுண்ணறிவு டோக்கன் கணக்கீடு மற்றும் செலவு பகுப்பாய்வு.",
  },
  python: {
    label: "Python code",
    text: `def estimate_cost(tokens: int, rate_per_million: float) -> float:\n    return round((tokens / 1_000_000) * rate_per_million, 6)`,
  },
  json: {
    label: "JSON",
    text: `{\n  "model": "gpt-4o",\n  "input_tokens": 1240,\n  "output_tokens": 380,\n  "cached": false\n}`,
  },
  emoji: {
    label: "Emoji",
    text: "TokenMeter ⚡ tracks AI spend 💰 across multi-agent pipelines 🤖🚀",
  },
};

const SEGMENT_COLORS = [
  "bg-[#C4F765]/15 border-[#C4F765]/35 text-[#F4F5F6]",
  "bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#F4F5F6]",
  "bg-[#A78BFA]/15 border-[#A78BFA]/35 text-[#F4F5F6]",
  "bg-[#EAB54E]/15 border-[#EAB54E]/35 text-[#F4F5F6]",
  "bg-[#4ADE80]/15 border-[#4ADE80]/35 text-[#F4F5F6]",
];

type VizTab = "tokens" | "ids" | "bytes";

export function CalculatorPage({
  models,
  onError,
}: {
  models: ModelInfo[];
  onError: (msg: string | null) => void;
}) {
  const [text, setText] = useState(EXAMPLES.english.text);
  const [selector, setSelector] = useState("enc:cl100k_base");
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [vizTab, setVizTab] = useState<VizTab>("tokens");
  const [hoveredToken, setHoveredToken] = useState<TokenDetail | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TokenCountResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const isEncodingMode = selector.startsWith("enc:");
  const selectedEncoding = isEncodingMode ? selector.slice(4) : undefined;
  const selectedModel = !isEncodingMode
    ? models.find((m) => m.id === selector)
    : undefined;

  const lineCount = Math.max(8, text.split("\n").length);

  const handleCount = async () => {
    setLoading(true);
    onError(null);
    try {
      const res = await api.countTokens(
        text,
        selectedModel?.id,
        selectedEncoding
      );
      setResult(res);
      setHoveredToken(res.token_details[0] ?? null);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to count tokens.");
    } finally {
      setLoading(false);
    }
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {
      onError("Clipboard read permission denied by browser.");
    }
  };

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setText(reader.result);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const copyPayload = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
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
    a.download = `toknix-tokens-${result.encoding}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const contextUtilization =
    selectedModel && result
      ? Math.min(100, (result.tokens / selectedModel.context_window) * 100)
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#F4F5F6]">
          Token Calculator
        </h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Interactive tokenization playground backed by tiktoken encodings.
        </p>
      </div>

      {/* 60:40 Split Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Panel (60% -> 7/12) */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-wrap">
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[#C4F765]" />
              Input editor
            </CardTitle>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value=""
                onChange={(e) => {
                  const key = e.target.value;
                  if (key && EXAMPLES[key]) setText(EXAMPLES[key].text);
                }}
                aria-label="Load example prompt"
                className="w-36 py-1.5 text-xs"
              >
                <option value="" disabled>
                  Examples...
                </option>
                {Object.entries(EXAMPLES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>

              <Select
                value={selector}
                onChange={(e) => setSelector(e.target.value)}
                aria-label="Select tokenizer or model"
                className="w-48 py-1.5 text-xs font-mono"
              >
                <optgroup label="Tokenizers">
                  <option value="enc:cl100k_base">cl100k_base</option>
                  <option value="enc:o200k_base">o200k_base</option>
                  <option value="enc:p50k_base">p50k_base</option>
                </optgroup>
                <optgroup label="Registry Models">
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.provider} · {m.name}
                    </option>
                  ))}
                </optgroup>
              </Select>
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            <div className="flex overflow-hidden rounded-md border border-[#2B2E33] bg-[#0C0D0F]">
              {showLineNumbers && (
                <div
                  aria-hidden="true"
                  className="min-w-[40px] select-none border-r border-[#2B2E33] bg-[#1E2024] px-2.5 py-3 text-right font-mono text-xs leading-6 text-[#959DA9]"
                >
                  {Array.from({ length: lineCount }, (_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
              )}
              <textarea
                rows={10}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste text, code, Unicode, or JSON to tokenize..."
                aria-label="Text to tokenize"
                className="w-full resize-y bg-transparent px-3.5 py-3 font-mono text-sm leading-6 text-[#F4F5F6] placeholder:text-[#959DA9] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLineNumbers((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors ${
                    showLineNumbers
                      ? "border-[#C4F765]/40 bg-[#1E2024] text-[#F4F5F6]"
                      : "border-[#2B2E33] bg-[#0C0D0F] text-[#9CA3AF]"
                  }`}
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                  Lines
                </button>
                <span className="font-mono text-xs text-[#959DA9]">
                  {text.length.toLocaleString()}
                  {selectedModel
                    ? ` chars · ${(selectedModel.context_window / 1000).toFixed(0)}K ctx`
                    : " chars"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".txt,.md,.py,.ts,.tsx,.js,.json,.csv"
                  onChange={handleUpload}
                  className="hidden"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload
                </Button>
                <Button variant="secondary" size="sm" onClick={handlePaste}>
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  Paste
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setText("");
                    setResult(null);
                    setHoveredToken(null);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </Button>
                <Button onClick={handleCount} loading={loading}>
                  Calculate Tokens
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Panel (40% -> 5/12) */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Token analysis</CardTitle>
            {result && <Badge variant="lime">{result.encoding}</Badge>}
          </CardHeader>
          <CardContent>
            {!result ? (
              <EmptyState
                title="Ready to tokenize"
                description="Click Calculate Tokens to inspect exact token count, vocabulary size, and byte-level tokens."
              />
            ) : (
              <div className="space-y-4">
                <div className="rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-4">
                  <p className="text-xs text-[#9CA3AF]">Exact text tokens</p>
                  <p className="mt-1 font-mono text-4xl font-semibold tabular-nums text-[#C4F765]">
                    {result.tokens.toLocaleString()}
                    <span className="ml-2 text-sm font-normal text-[#9CA3AF]">
                      tokens
                    </span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {[
                    { label: "Characters", value: result.characters.toLocaleString() },
                    { label: "Words", value: result.words.toLocaleString() },
                    { label: "Chars / token", value: String(result.chars_per_token) },
                    { label: "Vocab size", value: result.vocab_size.toLocaleString() },
                    { label: "Tokenizer", value: result.encoding },
                    { label: "Lines", value: result.lines.toLocaleString() },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-2.5"
                    >
                      <p className="text-[11px] text-[#9CA3AF]">{stat.label}</p>
                      <p className="mt-0.5 truncate font-mono text-sm font-semibold tabular-nums text-[#F4F5F6]">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                {selectedModel && contextUtilization !== null && (
                  <div className="rounded-md border border-[#2B2E33] bg-[#1E2024] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9CA3AF]">
                        Context utilization ({selectedModel.name})
                      </span>
                      <span className="font-mono text-[#F4F5F6]">
                        {contextUtilization.toFixed(2)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-sm bg-[#0C0D0F]">
                      <div
                        className="tx-bar h-full bg-[#C4F765]"
                        style={{ width: `${Math.max(1, contextUtilization)}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 text-xs text-[#9CA3AF]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#959DA9]" />
                  <span>
                    {result.tokenizer_note ??
                      "Counts reflect raw text tokens only."}{" "}
                    Live API requests add chat message framing and tool-schema overhead.
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Token Visualization, Details Table & Tokenizer Comparison */}
      {result && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-wrap">
              <div className="flex items-center gap-3">
                <CardTitle>Token inspection</CardTitle>
                <div className="inline-flex rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-0.5">
                  {(
                    [
                      { id: "tokens", label: "Visualization" },
                      { id: "ids", label: "Numerical IDs" },
                      { id: "bytes", label: "Raw Bytes" },
                    ] as { id: VizTab; label: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setVizTab(t.id)}
                      className={`rounded px-2.5 py-1 text-xs transition-colors ${
                        vizTab === t.id
                          ? "bg-[#1E2024] font-medium text-[#C4F765]"
                          : "text-[#9CA3AF] hover:text-[#F4F5F6]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={copyPayload}>
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "Copied" : "Copy JSON"}
                </Button>
                <Button variant="secondary" size="sm" onClick={exportJson}>
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Hover Inspector Bar */}
              <div className="flex flex-wrap items-center gap-4 rounded-md border border-[#2B2E33] bg-[#0C0D0F] px-3 py-2 text-xs">
                <span className="text-[#959DA9]">Inspector:</span>
                {hoveredToken ? (
                  <>
                    <span className="font-mono text-[#9CA3AF]">
                      idx{" "}
                      <strong className="text-[#F4F5F6]">
                        {hoveredToken.index}
                      </strong>
                    </span>
                    <span className="font-mono text-[#9CA3AF]">
                      id{" "}
                      <strong className="text-[#C4F765]">
                        {hoveredToken.id}
                      </strong>
                    </span>
                    <span className="font-mono text-[#9CA3AF]">
                      bytes{" "}
                      <strong className="text-[#F4F5F6]">
                        [{hoveredToken.bytes_hex}]
                      </strong>
                    </span>
                    <span className="font-mono text-[#9CA3AF]">
                      text{" "}
                      <strong className="text-[#F4F5F6]">
                        {JSON.stringify(hoveredToken.text)}
                      </strong>
                    </span>
                  </>
                ) : (
                  <span className="text-[#959DA9]">
                    Hover any token segment below to inspect ID and bytes.
                  </span>
                )}
              </div>

              {vizTab === "tokens" && (
                <div className="flex flex-wrap gap-1.5 rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 font-mono text-sm">
                  {result.token_details.map((tok, i) => (
                    <span
                      key={`${tok.index}-${tok.id}`}
                      onMouseEnter={() => setHoveredToken(tok)}
                      title={`#${tok.index} | ID ${tok.id} | [${tok.bytes_hex}]`}
                      className={`cursor-default rounded border px-1.5 py-0.5 whitespace-pre ${
                        SEGMENT_COLORS[i % SEGMENT_COLORS.length]
                      }`}
                    >
                      {tok.text.replace(/ /g, "·").replace(/\n/g, "↵\n")}
                    </span>
                  ))}
                </div>
              )}

              {vizTab === "ids" && (
                <div className="flex flex-wrap gap-1.5 rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 font-mono text-xs">
                  {result.token_details.map((tok) => (
                    <span
                      key={`${tok.index}-${tok.id}`}
                      onMouseEnter={() => setHoveredToken(tok)}
                      className="rounded border border-[#2B2E33] bg-[#17191C] px-2 py-1 text-[#C4F765] hover:border-[#C4F765]"
                    >
                      {tok.id}
                    </span>
                  ))}
                </div>
              )}

              {vizTab === "bytes" && (
                <div className="flex flex-wrap gap-1.5 rounded-md border border-[#2B2E33] bg-[#0C0D0F] p-3 font-mono text-xs">
                  {result.token_details.map((tok) => (
                    <span
                      key={`${tok.index}-${tok.id}`}
                      onMouseEnter={() => setHoveredToken(tok)}
                      className="rounded border border-[#2B2E33] bg-[#17191C] px-2 py-1 text-[#9CA3AF] hover:border-[#C4F765]"
                    >
                      {tok.bytes_hex}
                    </span>
                  ))}
                </div>
              )}

              {result.truncated_details && (
                <p className="text-xs text-[#EAB54E]">
                  Showing first 1,500 tokens in inspection table.
                </p>
              )}

              {/* Detailed Token Table */}
              <div className="max-h-64 overflow-auto rounded-md border border-[#2B2E33]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 border-b border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Index</th>
                      <th className="px-3 py-2 font-medium">Token ID</th>
                      <th className="px-3 py-2 font-medium">Token Bytes (Hex)</th>
                      <th className="px-3 py-2 font-medium">Decoded Text</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2E33] font-mono">
                    {result.token_details.slice(0, 200).map((tok) => (
                      <tr
                        key={tok.index}
                        onMouseEnter={() => setHoveredToken(tok)}
                        className="hover:bg-[#1E2024]/60"
                      >
                        <td className="px-3 py-1.5 text-[#959DA9]">{tok.index}</td>
                        <td className="px-3 py-1.5 text-[#C4F765]">{tok.id}</td>
                        <td className="px-3 py-1.5 text-[#9CA3AF]">
                          {tok.bytes_hex}
                        </td>
                        <td className="px-3 py-1.5 text-[#F4F5F6] whitespace-pre">
                          {JSON.stringify(tok.text)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Tokenizer Comparison */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-[#C4F765]" />
                Tokenizer comparison
              </CardTitle>
              <span className="text-xs text-[#959DA9]">
                cl100k_base · o200k_base · p50k_base
              </span>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {result.tokenizer_comparison.map((cmp) => (
                <div
                  key={cmp.encoding}
                  className={`rounded-md border p-3.5 ${
                    cmp.encoding === result.encoding
                      ? "border-[#C4F765]/50 bg-[#1E2024]"
                      : "border-[#2B2E33] bg-[#0C0D0F]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-medium text-[#F4F5F6]">
                      {cmp.encoding}
                    </span>
                    {cmp.encoding === result.encoding && (
                      <Badge variant="lime">Active</Badge>
                    )}
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#C4F765]">
                    {cmp.tokens.toLocaleString()}
                    <span className="ml-1.5 text-xs font-normal text-[#9CA3AF]">
                      tokens
                    </span>
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#959DA9]">
                    {cmp.chars_per_token} chars/tok · vocab{" "}
                    {cmp.vocab_size.toLocaleString()}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
