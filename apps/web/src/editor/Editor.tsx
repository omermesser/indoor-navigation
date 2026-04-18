import { EditorCanvas } from "./components/EditorCanvas";
import { EditorInspectorPanel } from "./components/EditorInspectorPanel";
import { EditorToolsPanel } from "./components/EditorToolsPanel";
import { EditorTopBar } from "./components/EditorTopBar";
import { EditorProvider } from "./context/EditorProvider";
import { EditorStatusBar } from "./components/EditorStatusBar";

export const Editor = () => {
  return (
    <EditorProvider>
      <div className="flex h-dvh flex-col overflow-hidden bg-slate-100 text-slate-900">
        <EditorTopBar />
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <EditorToolsPanel />
          <EditorCanvas />
          <EditorInspectorPanel />
        </div>
        <EditorStatusBar />
      </div>
    </EditorProvider>
  );
};
