import { cn } from "../../utils/cn";

type LogoProps = {
  /** Sizing is height-driven and applied to the mark; pass e.g. `h-7`. */
  className?: string;
  /** Show the "INDOOR / NAVIGATION" wordmark beside the mark (default true). */
  showWordmark?: boolean;
};

// The brand mark: an isometric cube — one mint body, the top face a slightly
// darker mint. Rebuilt from the official icon.
const LogoMark = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 64 64"
    className={cn("h-7 w-auto", className)}
    role="img"
    aria-label="Indoor Navigation"
  >
    {/* Body — one uniform mint color across both front faces */}
    <polygon points="13,20 32,34 32,52 13,38" fill="#34c6a6" />
    <polygon points="32,34 51,20 51,38 32,52" fill="#34c6a6" />
    {/* Top face — slightly darker mint, with a smaller off-center cut extending to the bottom edge */}
    <path
      d="M32,6 L51,20 L32,34 L13,20 Z M32,20 L22.5,27 L32,34 L41.5,27 Z"
      fill="#1fb097"
      fillRule="evenodd"
    />
  </svg>
);

export const Logo = ({ className, showWordmark = true }: LogoProps) => (
  <span className="inline-flex items-center gap-2.5">
    <LogoMark className={className} />
    {/* Wordmark uses fixed sizes (not em) so it renders identically regardless
        of the surrounding font-size. Tuned for the standard h-7 mark. */}
    {showWordmark ? (
      <span className="flex flex-col gap-0.5 text-left leading-none">
        <span className="text-lg font-extrabold leading-none tracking-tight text-slate-800">
          INDOOR
        </span>
        <span className="text-[0.6rem] font-semibold leading-none tracking-[0.3em] text-brand-600">
          NAVIGATION
        </span>
      </span>
    ) : null}
  </span>
);
