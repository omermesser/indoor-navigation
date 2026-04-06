import { ActionButton } from "../../components/ui/ActionButton";

export const EditorTopBar = () => {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700">
      <div className="flex min-w-0 items-center gap-4">
        <div className="text-lg font-bold tracking-tight text-blue-700">
          My Map
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-slate-300">/</span>
          <span className="truncate font-bold text-slate-800">
            Floor 1 - Ground Floor
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ActionButton
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-0"
          aria-label="Undo"
        >
          ↶
        </ActionButton>
        <ActionButton
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-0"
          aria-label="Redo"
        >
          ↷
        </ActionButton>
        <div className="mx-1 h-4 w-px bg-slate-200" />
        <ActionButton
          variant="ghost"
          size="sm"
          className="h-8 px-4 text-slate-600"
        >
          Save
        </ActionButton>
        <ActionButton variant="primary" size="sm" className="h-8 px-4">
          Export
        </ActionButton>
      </div>
    </header>
  );
};
