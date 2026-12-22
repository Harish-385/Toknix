import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import { SearchDialog } from "./components/SearchDialog";
import { Badge } from "./components/ui/Badge";
import { Button } from "./components/ui/Button";
import { Sparkline } from "./components/ui/Sparkline";
import { DocsPage } from "./pages/DocsPage";
import { PricingDirectoryPage } from "./pages/PricingDirectoryPage";
import type { ModelInfo } from "./services/api";

const SAMPLE_MODELS: ModelInfo[] = [
  {
    id: "gpt-4o",
    provider: "OpenAI",
    name: "GPT-4o",
    family: "GPT",
    context_window: 128000,
    input_per_1m: 2.5,
    output_per_1m: 10.0,
    cached_input_per_1m: 1.25,
    capabilities: ["text", "vision"],
    billing_rules: "Billed per 1M tokens.",
    source_url: "https://openai.com/api/pricing/",
    verified_at: "2026-12-01",
  },
];

describe("Toknix Phase 1 UI components & public pages", () => {
  it("renders Badge and Button primitives", () => {
    render(
      <div>
        <Badge variant="lime">v2026-12-14</Badge>
        <Button>Calculate</Button>
      </div>
    );
    expect(screen.getByText("v2026-12-14")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Calculate" })).toBeTruthy();
  });

  it("renders Sparkline SVG when given 2+ points", () => {
    const { container } = render(<Sparkline data={[10, 20, 15]} />);
    expect(container.querySelector("polyline")).toBeTruthy();
  });

  it("renders PricingDirectoryPage with model data", () => {
    render(
      <PricingDirectoryPage models={SAMPLE_MODELS} registryVersion="2026-12-14" />
    );
    expect(screen.getByText("GPT-4o")).toBeTruthy();
    expect(screen.getByText("Version 2026-12-14")).toBeTruthy();
  });

  it("renders DocsPage API endpoints", () => {
    render(<DocsPage />);
    expect(screen.getByText("/api/v1/tokens/count")).toBeTruthy();
    expect(screen.getByText("/api/v1/pricing")).toBeTruthy();
  });
});

describe("Workspace search", () => {
  it("opens the selected page or filters by project name and model ID", () => {
    const onSelect = vi.fn();
    const dialog = createRef<HTMLDialogElement>();
    const { container, unmount } = render(
      <SearchDialog
        dialog={dialog}
        pages={[{ id: "analytics", label: "Usage Analytics" }]}
        projects={[{ name: "PlacementAssist", provider: "OpenAI" }]}
        models={SAMPLE_MODELS}
        onSelect={onSelect}
      />
    );
    dialog.current!.close = vi.fn();
    const input = container.querySelector("input")!;
    const enter = () => fireEvent.keyDown(input, { key: "Enter" });
    enter();
    expect(onSelect).toHaveBeenLastCalledWith("analytics", "");
    fireEvent.change(input, { target: { value: "openai" } });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    enter();
    expect(onSelect).toHaveBeenLastCalledWith("pricing", "gpt-4o");
    fireEvent.change(input, { target: { value: "place" } });
    enter();
    expect(onSelect).toHaveBeenLastCalledWith("overview", "PlacementAssist");
    fireEvent.change(input, { target: { value: "missing" } });
    enter();
    expect(onSelect).toHaveBeenCalledTimes(3);
    unmount();
  });
});
