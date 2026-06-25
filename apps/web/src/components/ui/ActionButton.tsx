import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../utils/cn";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "success";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  active?: boolean;
  leadingIcon?: ReactNode;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800",
  secondary:
    "bg-slate-100 text-slate-600 hover:bg-slate-200 active:bg-slate-300",
  danger: "bg-red-700 text-white hover:bg-red-800 active:bg-red-900",
  ghost: "text-slate-700 hover:bg-slate-100 active:bg-slate-200",
  success:
    "bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800",
};

const sizeClasses: Record<NonNullable<Props["size"]>, string> = {
  sm: "px-3 py-1.5 text-[0.8rem]",
  md: "px-3.5 py-2 text-sm",
};

export const ActionButton = ({
  variant = "secondary",
  size = "md",
  active,
  className,
  leadingIcon,
  children,
  type = "button",
  ...props
}: Props) => (
  <button
    type={type}
    className={cn(
      "inline-flex items-center justify-center gap-2 rounded font-medium shadow-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50",
      sizeClasses[size],
      variantClasses[variant],
      active ? "ring-2 ring-brand-500/30 shadow-md" : null,
      className,
    )}
    {...props}
  >
    {leadingIcon ? <span className="text-[0.95em]">{leadingIcon}</span> : null}
    <span>{children}</span>
  </button>
);
