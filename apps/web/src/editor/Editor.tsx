import type { Building } from "@indoor/map-types";
import { EditorCanvas } from "./components/EditorCanvas";
import { EditorInspectorPanel } from "./components/EditorInspectorPanel";
import { EditorToolsPanel } from "./components/EditorToolsPanel";
import { EditorTopBar } from "./components/EditorTopBar";
import { EditorProvider } from "./context/EditorProvider";
import { EditorStatusBar } from "./components/EditorStatusBar";
import { EditorLoading } from "./components/EditorLoading";
import { useEditorContext } from "./context/EditorContext";

const EditorShell = () => {
  const { isLoading } = useEditorContext();

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-100 text-slate-900">
      <EditorTopBar />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <EditorToolsPanel />
        {isLoading ? <EditorLoading /> : <EditorCanvas />}
        <EditorInspectorPanel />
      </div>
      <EditorStatusBar />
    </div>
  );
};

export const Editor = ({ building }: { building: Building }) => {
  return (
    <EditorProvider building={building}>
      <EditorShell />
    </EditorProvider>
  );
};
