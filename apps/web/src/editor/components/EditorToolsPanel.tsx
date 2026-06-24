import { useEditorContext } from "../context/EditorContext";
import { NODE_TOOL_ORDER } from "../constants/editor.constants";
import { ActionButton } from "../../components/ui/ActionButton";
import { ToolIcon } from "../../components/ui/ToolIcon";
import { cn } from "../../utils/cn";

export const EditorToolsPanel = () => {
  const editor = useEditorContext();

  const handleToolChange = (tool: (typeof NODE_TOOL_ORDER)[number]) => {
    editor.setSelection({ entity: "none" });
    editor.setActiveTool(tool);
    editor.clearDraftState();
  };

  return (
    <aside className="flex h-full w-17 shrink-0 flex-col items-center gap-2 overflow-y-auto border-r border-slate-200 bg-white/80 px-1 py-2 backdrop-blur-sm">
      <div className="mt-1.5 grid w-full gap-1.5">
        {NODE_TOOL_ORDER.map((tool) => {
          const active = editor.activeTool === tool;
          const toolLabel = tool.toUpperCase();

          return (
            <ActionButton
              key={tool}
              size="sm"
              variant="ghost"
              onClick={() => handleToolChange(tool)}
              className={cn(
                "h-14 w-full min-w-0 overflow-hidden rounded-xl border-0 border-r-2 px-1 shadow-none",
                active
                  ? "border-r-brand-500 bg-brand-50 hover:bg-brand-50 active:bg-brand-50"
                  : "border-r-transparent bg-transparent text-slate-500 hover:border-r-brand-400 hover:bg-brand-50 hover:text-slate-900",
              )}
              aria-label={tool}
              title={tool}
            >
              <span className="flex w-full min-w-0 flex-col items-center gap-0.5 px-0.5 text-center leading-none">
                <ToolIcon tool={tool} active={active} />
                <span className={cn(
                  "w-full truncate text-center text-[0.58rem] font-semibold tracking-[0.08em]",
                  active ? "text-brand-700" : "text-slate-400",
                )}>
                  {toolLabel}
                </span>
              </span>
            </ActionButton>
          );
        })}
      </div>
    </aside>
  );
};
