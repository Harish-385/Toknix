import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-[#C4F765] text-[#0C0D0F] font-semibold border border-[#C4F765] hover:bg-[#cff97e]",
  secondary:
    "bg-[#1E2024] text-[#F4F5F6] font-medium border border-[#2B2E33] hover:bg-[#25282D] hover:border-[#3B3F46]",
  ghost:
    "bg-transparent text-[#9CA3AF] font-medium border border-transparent hover:bg-[#1E2024] hover:text-[#F4F5F6]",
  danger:
    "bg-[#1E2024] text-[#EF6464] font-medium border border-[#2B2E33] hover:border-[#EF6464]/60",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-2.5 py-1.5 text-xs rounded-md",
  md: "px-3.5 py-2 text-sm rounded-md",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      aria-busy={loading}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 tx-button disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4F765] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0C0D0F] ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}
