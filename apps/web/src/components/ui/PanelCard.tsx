import type { ReactNode } from "react";
import { cn } from "../../utils/cn";

type Props = {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  hideHeader?: boolean;
};

export const PanelCard = ({
  title,
  subtitle,
  action,
  children,
  className,
  hideHeader = false,
}: Props) => (
  <section
    className={cn(
      "rounded-2xl border border-slate-200/80 bg-white/90 p-3 shadow-sm backdrop-blur",
      className,
    )}
  >
    {hideHeader ? null : (
      <header className="mb-2.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-slate-500">
            {title}
          </p>
          {subtitle ? (
            <p className="mt-1 text-sm leading-6 text-slate-600">{subtitle}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
    )}
    <div className="grid gap-2.5">{children}</div>
  </section>
);
