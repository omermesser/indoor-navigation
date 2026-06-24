import { useEditorContext } from "../context/EditorContext";

export const EditorStatusBar = () => {
  const editor = useEditorContext();

  let coordX: number | null = null;
  let coordY: number | null = null;

  if (editor.selectedNode) {
    coordX = editor.selectedNode.position.x;
    coordY = editor.selectedNode.position.y;
  } else if (editor.selectedWall && editor.selectedWall.points.length > 0) {
    coordX = editor.selectedWall.points[0].x;
    coordY = editor.selectedWall.points[0].y;
  } else if (
    editor.selectedRoom?.outline &&
    editor.selectedRoom.outline.length > 0
  ) {
    coordX = editor.selectedRoom.outline[0].x;
    coordY = editor.selectedRoom.outline[0].y;
  } else if (editor.selectedEdge) {
    const fromNode = editor.nodeLookup.get(editor.selectedEdge.fromNodeId);
    if (fromNode) {
      coordX = fromNode.position.x;
      coordY = fromNode.position.y;
    }
  }

  return (
    <footer className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[11px] font-medium tabular-nums text-slate-500">
      <div className="flex min-w-0 items-center gap-2 whitespace-nowrap">
        <div className="flex w-30 shrink-0 items-center gap-1 pl-3">
          <span className="w-9 text-brand-600">Tool:</span>
          <span className="text-brand-600">{editor.activeTool}</span>
        </div>
        <span className="text-slate-300">|</span>
        <div className="flex w-32.5 shrink-0 items-center justify-center gap-2">
          <div className="flex items-center gap-0.5">
            <span className="w-3">X:</span>
            <span className="w-10 text-center">
              {coordX !== null ? coordX.toFixed(1) : "--"}
            </span>
          </div>
          <div className="flex items-center gap-0.5">
            <span className="w-3">Y:</span>
            <span className="w-10 text-center">
              {coordY !== null ? coordY.toFixed(1) : "--"}
            </span>
          </div>
        </div>
        <span className="text-slate-300">|</span>
        <div className="flex w-22.5 shrink-0 items-center justify-center">
          <span>Zoom: {editor.zoomLevel}%</span>
        </div>
      </div>
      <div className="flex items-center justify-center whitespace-nowrap">
        <span className="flex max-w-70 shrink-0 items-center justify-center gap-1 text-center text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          <span className="truncate text-slate-600">
            {editor.selection.entity === "none"
              ? "No selection"
              : editor.selectedSummary}
          </span>
        </span>
      </div>
    </footer>
  );
};
