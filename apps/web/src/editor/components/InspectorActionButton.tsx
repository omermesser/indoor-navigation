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
    "border border-blue-100 bg-blue-50 text-blue-600 hover:border-blue-600 hover:bg-blue-600 hover:text-white active:border-blue-700 active:bg-blue-700 active:text-white",
  neutral:
    "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100",
  danger:
    "border border-rose-100 bg-rose-50 text-rose-500 hover:border-rose-500 hover:bg-rose-100 hover:text-rose-700 active:border-rose-600 active:bg-rose-200 active:text-rose-800",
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
