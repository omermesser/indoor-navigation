import { cn } from "../../utils/cn";

type ToolIconProps = {
  tool: string;
  active?: boolean;
};

const toolGlyphs: Record<string, string> = {
  select: "near_me",
  point: "fiber_manual_record",
  portal: "door_open",
  poi: "location_on",
  qr: "qr_code_scanner",
  edge: "polyline",
  wall: "horizontal_rule",
  room: "crop_square",
};

export const ToolIcon = ({ tool, active }: ToolIconProps) => {
  const glyph = toolGlyphs[tool] ?? "help";

  return (
    <span
      className={cn(
        "material-symbols-outlined text-[20px] leading-none",
        active ? "text-blue-700" : "text-slate-400",
      )}
      aria-hidden="true"
    >
      {glyph}
    </span>
  );
};
