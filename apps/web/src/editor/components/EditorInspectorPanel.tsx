import type { ChangeEvent, ReactNode } from "react";
import type { PortalKind } from "@indoor/map-types";
import { useEditorContext } from "../context/EditorContext";
import { formatDistance } from "../constants/editor.constants";
import { ActionButton } from "../../components/ui/ActionButton";
import { PanelCard } from "../../components/ui/PanelCard";
import { cn } from "../../utils/cn";
import { InspectorActionButton } from "./InspectorActionButton";
import { PortalConnections } from "./PortalConnections";

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

const badgeClassName =
  "inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700";

const kindBadgeClassName =
  "inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-700 shadow-sm";

const portalKinds: PortalKind[] = [
  "entrance",
  "exit",
  "stairs",
  "elevator",
  "escalator",
];

const toolLabels: Record<string, string> = {
  select: "Select",
  point: "Point",
  portal: "Portal",
  poi: "POI",
  qr: "QR",
  edge: "Edge",
  wall: "Wall",
  room: "Room",
};

const toolHelp: Record<string, string> = {
  select: "Inspect and edit existing entities.",
  point: "Place routing waypoints that shape paths through the floor plan.",
  portal: "Add access nodes for entrances, exits, stairs, and elevators.",
  poi: "Create searchable destinations with labels and keywords.",
  qr: "Bind a physical QR marker to a known map location.",
  edge: "Connect two nodes to define a walkable route.",
  wall: "Trace blocking geometry to keep movement realistic.",
  room: "Draw room outlines and capture room metadata.",
};

const nodeKindLabels: Record<string, string> = {
  point: "Waypoint",
  portal: "Portal",
  poi: "Point of interest",
  qr: "QR",
};

const nodeKindDescriptions: Record<string, string> = {
  point: "Routing node used to shape paths between destinations.",
  portal: "Connection node for stairs, elevators, entrances, and exits.",
  poi: "Searchable destination that can carry labels, categories, and keywords.",
  qr: "Physical QR marker tied to a known map location.",
};

type FieldProps = {
  label: string;
  children: ReactNode;
  hint?: string;
};

const Field = ({ label, hint, children }: FieldProps) => (
  <label className="grid gap-1.5">
    <span className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-slate-500">
      {label}
    </span>
    {children}
    {hint ? (
      <span className="text-xs leading-5 text-slate-500">{hint}</span>
    ) : null}
  </label>
);

type StatTileProps = {
  label: string;
  value: string;
  tone?: "blue" | "slate" | "emerald";
};

const toneClasses: Record<NonNullable<StatTileProps["tone"]>, string> = {
  blue: "border-blue-100 bg-blue-50 text-blue-700",
  slate: "border-slate-200 bg-slate-50 text-slate-700",
  emerald: "border-emerald-100 bg-emerald-50 text-emerald-700",
};

const StatTile = ({ label, value, tone = "slate" }: StatTileProps) => (
  <div className={cn("rounded-xl border px-3 py-2.5", toneClasses[tone])}>
    <div className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] opacity-80">
      {label}
    </div>
    <div className="mt-1 text-sm font-semibold text-slate-900">{value}</div>
  </div>
);

export const EditorInspectorPanel = () => {
  const editor = useEditorContext();

  const panelTitle =
    editor.selection.entity === "none" ? "Inspector" : "Editing";
  const panelSubtitle =
    editor.selection.entity === "none"
      ? editor.activeTool === "select"
        ? "Map overview and tool guidance"
        : `${toolLabels[editor.activeTool] ?? editor.activeTool} tool`
      : editor.selectedSummary;

  return (
    <aside
      className={cn(
        "relative shrink-0 overflow-hidden border-l border-slate-200/80 bg-slate-50/90 shadow-[inset_1px_0_0_rgba(255,255,255,0.75)] transition-[width] duration-100 ease-out",
        editor.isInspectorOpen ? "w-88" : "w-8",
      )}
      aria-label="Inspector panel"
    >
      {editor.isInspectorOpen ? (
        <div className="flex h-full min-h-0 flex-col p-2.5">
          <header className="rounded-2xl bg-slate-900 px-4 py-3 text-white shadow-sm ring-1 ring-slate-950/10">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold">{panelTitle}</h2>
                <p className="mt-1 text-sm text-slate-300">{panelSubtitle}</p>
              </div>
              <button
                type="button"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-transparent text-lg font-semibold text-white transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                onClick={() => editor.setIsInspectorOpen(false)}
                aria-label="Collapse inspector"
              >
                ›
              </button>
            </div>
          </header>

          <div className="mt-2.5 grid flex-1 min-h-0 content-start gap-2.5 overflow-y-auto overflow-x-hidden pr-1">
            {editor.selection.entity === "none" ? (
              <>
                <PanelCard title="Tool guidance" hideHeader>
                  <div className="grid gap-2.5">
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200">
                      <span className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-slate-500">
                        Active tool
                      </span>
                      <span className={badgeClassName}>
                        {toolLabels[editor.activeTool] ?? editor.activeTool}
                      </span>
                    </div>
                    <p className="text-sm leading-6 text-slate-700">
                      {toolHelp[editor.activeTool] ??
                        "Select a tool or entity to continue."}
                    </p>
                  </div>
                </PanelCard>

                {(editor.activeTool === "wall" ||
                  editor.activeTool === "room") &&
                editor.draftPoints.length > 0 ? (
                  <PanelCard
                    title="Draft controls"
                    subtitle="Finish or discard the current draft"
                  >
                    <div className="flex flex-wrap gap-2">
                      <InspectorActionButton
                        tone="primary"
                        icon="check_circle"
                        onClick={() => {
                          if (
                            editor.activeTool === "wall" &&
                            editor.draftPoints.length >= 2
                          ) {
                            const wall = editor.createWall(editor.draftPoints);
                            if (wall) {
                              editor.setSelection({
                                entity: "wall",
                                id: wall.id,
                              });
                            }
                            editor.clearDraftState();
                          }

                          if (
                            editor.activeTool === "room" &&
                            editor.draftPoints.length >= 3
                          ) {
                            const room = editor.createRoom(editor.draftPoints);
                            if (room) {
                              editor.setSelection({
                                entity: "room",
                                id: room.id,
                              });
                            }
                            editor.clearDraftState();
                          }
                        }}
                        disabled={
                          (editor.activeTool === "wall" &&
                            editor.draftPoints.length < 2) ||
                          (editor.activeTool === "room" &&
                            editor.draftPoints.length < 3)
                        }
                      >
                        Finalize shape
                      </InspectorActionButton>
                      <InspectorActionButton
                        tone="neutral"
                        icon="cancel"
                        onClick={editor.clearDraftState}
                      >
                        Cancel draft
                      </InspectorActionButton>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <StatTile
                        label="Draft points"
                        value={String(editor.draftPoints.length)}
                        tone="blue"
                      />
                      <StatTile
                        label="Minimum needed"
                        value={editor.activeTool === "wall" ? "2" : "3"}
                      />
                    </div>
                  </PanelCard>
                ) : null}
              </>
            ) : null}

            {editor.selectedNode ? (
              <>
                <PanelCard
                  title="Node overview"
                  subtitle="Type, identity, and purpose"
                >
                  <div className="grid gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <div>
                      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-slate-500">
                        Node kind
                      </p>
                      <div className="mt-2">
                        <span className={kindBadgeClassName}>
                          {nodeKindLabels[editor.selectedNode.kind] ??
                            editor.selectedNode.kind}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm leading-6 text-slate-700">
                      {nodeKindDescriptions[editor.selectedNode.kind] ??
                        "This node can be used in the map editor."}
                    </p>
                  </div>

                  {editor.selectedNode.kind === "poi" ? (
                    <>
                      <Field
                        label="Label"
                        hint="Visible name shown in search and selection panels"
                      >
                        <input
                          className={inputClassName}
                          value={editor.selectedNode.data.label}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editor.updateSelectedNode((node) =>
                              node.kind === "poi"
                                ? {
                                    ...node,
                                    data: {
                                      ...node.data,
                                      label: event.target.value,
                                    },
                                  }
                                : node,
                            )
                          }
                        />
                      </Field>

                      <Field
                        label="Category"
                        hint="Optional classification such as reception, lab, or office"
                      >
                        <input
                          className={inputClassName}
                          value={editor.selectedNode.data.category ?? ""}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editor.updateSelectedNode((node) =>
                              node.kind === "poi"
                                ? {
                                    ...node,
                                    data: {
                                      ...node.data,
                                      category:
                                        event.target.value.trim() || undefined,
                                    },
                                  }
                                : node,
                            )
                          }
                        />
                      </Field>

                      <Field
                        label="Keywords"
                        hint="Comma-separated search terms for discovery"
                      >
                        <input
                          className={inputClassName}
                          value={(editor.selectedNode.data.keywords ?? []).join(
                            ", ",
                          )}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editor.updateSelectedNode((node) =>
                              node.kind === "poi"
                                ? {
                                    ...node,
                                    data: {
                                      ...node.data,
                                      keywords: event.target.value
                                        .split(",")
                                        .map((part) => part.trim())
                                        .filter(Boolean),
                                    },
                                  }
                                : node,
                            )
                          }
                        />
                      </Field>
                    </>
                  ) : null}

                  {editor.selectedNode.kind === "qr" ? (
                    <>
                      <Field label="Code" hint="Unique QR identifier">
                        <input
                          className={inputClassName}
                          value={editor.selectedNode.data.code}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editor.updateSelectedNode((node) =>
                              node.kind === "qr"
                                ? {
                                    ...node,
                                    data: {
                                      ...node.data,
                                      code: event.target.value,
                                    },
                                  }
                                : node,
                            )
                          }
                        />
                      </Field>

                      <Field label="Label" hint="Optional human-readable name">
                        <input
                          className={inputClassName}
                          value={editor.selectedNode.data.label ?? ""}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editor.updateSelectedNode((node) =>
                              node.kind === "qr"
                                ? {
                                    ...node,
                                    data: {
                                      ...node.data,
                                      label: event.target.value || undefined,
                                    },
                                  }
                                : node,
                            )
                          }
                        />
                      </Field>
                    </>
                  ) : null}

                  {editor.selectedNode.kind === "portal" ? (
                    <Field
                      label="Portal type"
                      hint="Defines how the node connects across floors or spaces"
                    >
                      <select
                        className={inputClassName}
                        value={editor.selectedNode.data.portalKind}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                          editor.updateSelectedNode((node) =>
                            node.kind === "portal"
                              ? {
                                  ...node,
                                  data: {
                                    ...node.data,
                                    portalKind: event.target
                                      .value as PortalKind,
                                  },
                                }
                              : node,
                          )
                        }
                      >
                        {portalKinds.map((portalKind) => (
                          <option key={portalKind} value={portalKind}>
                            {portalKind}
                          </option>
                        ))}
                      </select>
                    </Field>
                  ) : null}
                </PanelCard>

                {editor.selectedNode.kind === "portal" ? (
                  <PortalConnections node={editor.selectedNode} />
                ) : null}

                <PanelCard title="Node actions">
                  <div className="flex flex-wrap gap-2">
                    <InspectorActionButton
                      tone="primary"
                      icon="timeline"
                      onClick={() => {
                        editor.setActiveTool("edge");
                        editor.setEdgeStartNodeId(
                          editor.selectedNode?.id ?? null,
                        );
                      }}
                    >
                      Start edge
                    </InspectorActionButton>
                    <InspectorActionButton
                      tone="danger"
                      icon="delete"
                      onClick={editor.deleteSelection}
                    >
                      Delete
                    </InspectorActionButton>
                  </div>
                </PanelCard>

                <PanelCard title="Node ID">
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <p className="font-mono text-[11px] text-slate-700">
                      {editor.selectedNode.id}
                    </p>
                  </div>
                </PanelCard>
              </>
            ) : null}

            {editor.selectedEdge ? (
              <PanelCard title="Edge overview" subtitle="Connection controls">
                <div className="grid gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
                  <div className="grid grid-cols-[3rem_1fr] items-center gap-2">
                    <span className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-slate-500">
                      From
                    </span>
                    <span className="truncate font-mono text-[11px] text-slate-900">
                      {editor.selectedEdge.fromNodeId}
                    </span>
                  </div>
                  <div className="grid grid-cols-[3rem_1fr] items-center gap-2">
                    <span className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-slate-500">
                      To
                    </span>
                    <span className="truncate font-mono text-[11px] text-slate-900">
                      {editor.selectedEdge.toNodeId}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <StatTile
                    label="Distance"
                    value={formatDistance(editor.selectedEdge.distanceMeters)}
                    tone="blue"
                  />
                  <StatTile
                    label="Stroke width"
                    value={`${editor.selectedEdge.geometry?.strokeWidth ?? 3}px`}
                    tone="blue"
                  />
                </div>

                <Field
                  label="Stroke width"
                  hint="Controls how thick the edge is drawn"
                >
                  <input
                    className={inputClassName}
                    type="number"
                    min="1"
                    step="1"
                    value={editor.selectedEdge.geometry?.strokeWidth ?? 3}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      editor.updateSelectedEdgeWidth(Number(event.target.value))
                    }
                  />
                </Field>

                <ActionButton variant="danger" onClick={editor.deleteSelection}>
                  Delete edge
                </ActionButton>
              </PanelCard>
            ) : null}

            {editor.selectedWall ? (
              <PanelCard title="Wall overview" subtitle="Blocking geometry">
                <div className="grid grid-cols-2 gap-2">
                  <StatTile
                    label="Wall points"
                    value={`${editor.selectedWall.points.length}`}
                    tone="blue"
                  />
                  <StatTile
                    label="Blocking"
                    value={editor.selectedWall.isBlocking ? "Yes" : "No"}
                    tone="emerald"
                  />
                </div>

                <label className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  <span>
                    <span className="block font-medium text-slate-900">
                      Blocking
                    </span>
                    <span className="block text-xs text-slate-500">
                      Toggle whether this wall prevents movement.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={editor.selectedWall.isBlocking}
                    onChange={() =>
                      editor.updateSelectedWall((wall) => ({
                        ...wall,
                        isBlocking: !wall.isBlocking,
                      }))
                    }
                  />
                </label>

                <InspectorActionButton
                  tone="danger"
                  icon="delete"
                  onClick={editor.deleteSelection}
                >
                  Delete
                </InspectorActionButton>
              </PanelCard>
            ) : null}

            {editor.selectedRoom ? (
              <PanelCard title="Room overview" subtitle="Room metadata">
                <Field label="Name" hint="Human-friendly room label">
                  <input
                    className={inputClassName}
                    value={editor.selectedRoom.name}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      editor.updateSelectedRoom((room) => ({
                        ...room,
                        name: event.target.value,
                      }))
                    }
                  />
                </Field>

                <div className="grid grid-cols-3 gap-2">
                  <StatTile
                    label="Size"
                    value={`${editor.selectedRoom.sizeM2.toFixed(2)} m²`}
                    tone="blue"
                  />
                  <StatTile
                    label="Entries"
                    value={`${editor.selectedRoom.entryNodeIds.length}`}
                  />
                  <StatTile
                    label="Outline"
                    value={`${editor.selectedRoom.outline?.length ?? 0} pts`}
                    tone="emerald"
                  />
                </div>

                <InspectorActionButton
                  tone="danger"
                  icon="delete"
                  onClick={editor.deleteSelection}
                >
                  Delete
                </InspectorActionButton>
              </PanelCard>
            ) : null}
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="flex h-full w-full items-center justify-center bg-slate-900 text-white transition hover:bg-slate-800"
          onClick={() => editor.setIsInspectorOpen(true)}
          aria-label="Expand inspector"
        >
          <span className="rotate-180 text-lg font-semibold leading-none">
            ›
          </span>
        </button>
      )}
    </aside>
  );
};
