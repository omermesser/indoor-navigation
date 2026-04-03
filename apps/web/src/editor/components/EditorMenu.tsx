import { useEditorContext } from "../context/EditorContext";
import { NODE_KINDS, formatDistance } from "../constants/editor.constants";
import type { NodeKind } from "@indoor/map-types";

export const EditorMenu = () => {
  const editor = useEditorContext();

  const handleFinalizeDraftShape = () => {
    if (editor.activeTool === "wall" && editor.draftPoints.length >= 2) {
      editor.createWall(editor.draftPoints);
      editor.setDraftPoints([]);
    } else if (editor.activeTool === "room" && editor.draftPoints.length >= 3) {
      editor.createRoom(editor.draftPoints);
      editor.setDraftPoints([]);
    }
  };

  return (
    <aside className="panel sidebar">
      <h1>Indoor Map Editor</h1>

      <div className="section">
        <label htmlFor="map-name">Map Name</label>
        <input
          id="map-name"
          value={editor.map.name}
          onChange={(event) => editor.setMapName(event.target.value)}
        />
      </div>

      <div className="section split-two">
        <div>
          <label htmlFor="scale">Meters / Pixel</label>
          <input
            id="scale"
            type="number"
            min={0.001}
            step={0.001}
            value={editor.map.metersPerPixel}
            onChange={(event) =>
              editor.setMetersPerPixel(Number(event.target.value))
            }
          />
        </div>
        <div>
          <label htmlFor="grid-visibility">Grid Visibility</label>
          <select
            id="grid-visibility"
            value={editor.gridVisibility}
            onChange={(event) =>
              editor.setGridVisibility(
                event.target.value as "light" | "medium" | "dark",
              )
            }
          >
            <option value="light">Light</option>
            <option value="medium">Medium</option>
            <option value="dark">Dark</option>
          </select>
        </div>
      </div>

      <div className="section">
        <div className="toolbar" role="group" aria-label="Canvas tools">
          {(["select", "node", "edge", "wall", "room"] as const).map((tool) => (
            <button
              key={tool}
              type="button"
              className={editor.activeTool === tool ? "active" : ""}
              onClick={() => {
                editor.setActiveTool(tool);
                editor.clearDraftState();
              }}
            >
              {tool}
            </button>
          ))}
        </div>
        {editor.activeTool === "edge" && editor.edgeStartNodeId && (
          <p className="subtle">Edge start: {editor.edgeStartNodeId}</p>
        )}
        {(editor.activeTool === "wall" || editor.activeTool === "room") &&
          editor.draftPoints.length > 0 && (
            <p className="subtle">Draft points: {editor.draftPoints.length}</p>
          )}
      </div>

      <div className="section actions">
        <div className="split-two">
          <button
            type="button"
            onClick={handleFinalizeDraftShape}
            className={editor.draftPoints.length > 0 ? "highlight-action" : ""}
            disabled={
              editor.draftPoints.length === 0 ||
              (editor.activeTool === "room" && editor.draftPoints.length < 3) ||
              (editor.activeTool === "wall" && editor.draftPoints.length < 2)
            }
          >
            Finalize Shape
          </button>
          <button
            type="button"
            onClick={editor.clearDraftState}
            className={editor.draftPoints.length > 0 ? "highlight-action" : ""}
          >
            Cancel Draft
          </button>
        </div>
        <button
          type="button"
          onClick={editor.deleteSelection}
          disabled={editor.selection.entity === "none"}
        >
          Delete Selection
        </button>
        <button type="button" onClick={editor.triggerCanvasReset}>
          Reset View
        </button>
      </div>

      <div className="section stat-grid">
        <div>
          <span className="stat-label">Nodes</span>
          <strong>{editor.map.nodes.length}</strong>
        </div>
        <div>
          <span className="stat-label">Edges</span>
          <strong>{editor.map.edges.length}</strong>
        </div>
        <div>
          <span className="stat-label">Walls</span>
          <strong>{editor.map.walls.length}</strong>
        </div>
        <div>
          <span className="stat-label">Rooms</span>
          <strong>{editor.map.rooms.length}</strong>
        </div>
      </div>

      <div className="section">
        <span className="stat-label">Selected</span>
        <strong>{editor.selectedSummary}</strong>
        <p className="subtle" style={{ marginTop: "8px", fontSize: "12px" }}>
          Shift+Click to pan with select tool
        </p>
      </div>

      {editor.selectedNode && (
        <div className="section selection-form">
          <h2>Node Properties</h2>
          <label htmlFor="node-label">Label</label>
          <input
            id="node-label"
            value={editor.selectedNode.label}
            onChange={(event) =>
              editor.updateSelectedNode({ label: event.target.value })
            }
          />
          <label htmlFor="node-kind">Kind</label>
          <select
            id="node-kind"
            value={editor.selectedNode.kind}
            onChange={(event) =>
              editor.updateSelectedNode({
                kind: event.target.value as NodeKind,
              })
            }
          >
            {NODE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {kind}
              </option>
            ))}
          </select>
        </div>
      )}

      {editor.selectedEdge && (
        <div className="section selection-form">
          <h2>Edge</h2>
          <p className="subtle">
            {editor.selectedEdge.fromNodeId} to {editor.selectedEdge.toNodeId}
          </p>
          <p className="subtle">
            Distance: {formatDistance(editor.selectedEdge.distanceMeters)}
          </p>
          <p className="subtle">
            Distance is auto-calculated from connected nodes.
          </p>
          <label htmlFor="edge-width">Width (px)</label>
          <input
            id="edge-width"
            type="number"
            min={1}
            step={1}
            value={editor.selectedEdge.geometry?.strokeWidth ?? 3}
            onChange={(event) =>
              editor.updateSelectedEdgeWidth(Number(event.target.value))
            }
          />
        </div>
      )}
    </aside>
  );
};
