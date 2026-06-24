import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ActionButton } from "../../components/ui/ActionButton";
import { cn } from "../../utils/cn";

type InspectorActionTone = "primary" | "neutral" | "danger";

type InspectorActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: InspectorActionTone;
  icon?: string;
  children: ReactNode;
};

const toneClasses: Record<InspectorActionTone, string> = {
  primary:
    "border border-brand-100 bg-brand-50 text-brand-600 hover:border-brand-600 hover:bg-brand-600 hover:text-white active:border-brand-700 active:bg-brand-700 active:text-white",
  neutral:
    "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100",
  danger:
    "border border-red-100 bg-red-50 text-red-600 hover:border-red-200 hover:bg-red-100 hover:text-red-700 active:border-red-300 active:bg-red-200 active:text-red-800",
};

export const InspectorActionButton = ({
  tone = "neutral",
  icon,
  className,
  children,
  ...props
}: InspectorActionButtonProps) => {
  return (
    <ActionButton
      variant="ghost"
      size="sm"
      className={cn(
        "h-8 justify-start justify-self-start rounded-full px-3 text-[0.82rem] font-semibold shadow-sm",
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      <span className="flex items-center gap-2">
        {icon ? (
          <span className="material-symbols-outlined text-[18px] leading-none">
            {icon}
          </span>
        ) : null}
        <span>{children}</span>
      </span>
    </ActionButton>
  );
};
