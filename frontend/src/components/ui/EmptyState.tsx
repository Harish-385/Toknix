import type { ReactNode } from "react";
import { Inbox, Loader2 } from "lucide-react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="tx-card-enter flex flex-col items-center justify-center rounded-lg border border-dashed border-[#2B2E33] bg-[#17191C] px-6 py-10 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#2B2E33] bg-[#1E2024] text-[#9CA3AF]">
        <Inbox className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <p className="text-sm font-medium text-[#F4F5F6]">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-[#9CA3AF]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading data..." }: { label?: string }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="tx-skeleton h-20 rounded-lg border border-[#2B2E33]"
          />
        ))}
      </div>
      <div className="flex items-center justify-center gap-2.5 rounded-lg border border-[#2B2E33] bg-[#17191C] px-6 py-8 text-sm text-[#9CA3AF]">
        <Loader2 className="h-4 w-4 animate-spin text-[#C4F765]" />
        <span>{label}</span>
      </div>
    </div>
  );
}
