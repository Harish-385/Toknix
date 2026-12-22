import type { ReactNode } from "react";

type BadgeVariant = "default" | "lime" | "success" | "warning" | "error" | "muted";

const styles: Record<BadgeVariant, string> = {
  default: "bg-[#1E2024] text-[#F4F5F6] border-[#2B2E33]",
  lime: "bg-[#C4F765]/12 text-[#C4F765] border-[#C4F765]/35",
  success: "bg-[#4ADE80]/12 text-[#4ADE80] border-[#4ADE80]/30",
  warning: "bg-[#EAB54E]/12 text-[#EAB54E] border-[#EAB54E]/30",
  error: "bg-[#EF6464]/12 text-[#EF6464] border-[#EF6464]/30",
  muted: "bg-[#17191C] text-[#9CA3AF] border-[#2B2E33]",
};

export function Badge({
  variant = "default",
  children,
  className = "",
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium font-mono ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
