import { useState, type ChangeEvent, type ReactNode } from "react";
import type { PortalKind } from "@indoor/map-types";
import { useEditorContext } from "../context/EditorContext";
import { formatDistance } from "../constants/editor.constants";
import { PanelCard } from "../../components/ui/PanelCard";
import { cn } from "../../utils/cn";
import { InspectorActionButton } from "./InspectorActionButton";
import { PortalConnections } from "./PortalConnections";
import { QrExportCard } from "./QrExportCard";

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15";

const badgeClassName =
  "inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-brand-700";

const portalKinds: PortalKind[] = ["stairs", "elevator", "escalator"];

const toolLabels: Record<string, string> = {
  select: "Select",
  point: "Point",
  portal: "Portal",
  poi: "POI",
  edge: "Edge",
  wall: "Wall",
  room: "Room",
};

const toolHelp: Record<string, string> = {
  select:
    "Inspect and edit existing entities. Pan with middle mouse, Shift+drag, or Space+drag.",
  point: "Place routing waypoints that shape paths through the floor plan.",
  portal: "Add access nodes for stairs, elevators, and escalators.",
  poi: "Create searchable destinations with labels and keywords.",
  edge: "Connect two nodes to define a walkable route.",
  wall: "Trace blocking geometry to keep movement realistic.",
  room: "Draw room outlines and capture room metadata.",
};

const nodeKindLabels: Record<string, string> = {
  point: "Waypoint",
  portal: "Portal",
  poi: "Point of interest",
};

type FieldProps = {
  label: string;
  children: ReactNode;
  hint?: string;
};

const Field = ({ label, hint, children }: FieldProps) => (
  <label className="grid gap-1.5">
    <span className="text-xs font-medium text-slate-600">{label}</span>
    {children}
    {hint ? (
      <span className="text-xs leading-5 text-slate-500">{hint}</span>
    ) : null}
  </label>
);

// Compact single-metric readout (replaces the heavier stat tiles).
const Readout = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200/70">
    <span className="text-xs font-medium text-slate-500">{label}</span>
    <span className="text-sm font-semibold text-slate-900">{value}</span>
  </div>
);

type KeywordsFieldProps = {
  nodeId: string;
  keywords?: string[];
  onChange: (keywords: string[]) => void;
};

const KeywordsField = ({ nodeId, keywords, onChange }: KeywordsFieldProps) => {
  const [activeNodeId, setActiveNodeId] = useState(nodeId);
  const [text, setText] = useState(() => (keywords ?? []).join(", "));

  if (nodeId !== activeNodeId) {
    setActiveNodeId(nodeId);
    setText((keywords ?? []).join(", "));
  }

  return (
    <Field label="Keywords">
      <input
        className={inputClassName}
        value={text}
        placeholder="Comma-separated search terms"
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const val = event.target.value;
          setText(val);
          onChange(
            val
              .split(",")
              .map((part) => part.trim())
              .filter(Boolean),
          );
        }}
        onBlur={() => {
          setText(
            text
              .split(",")
              .map((part) => part.trim())
              .filter(Boolean)
              .join(", "),
          );
        }}
      />
    </Field>
  );
};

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

          <div className="mt-2.5 grid flex-1 min-h-0 content-start gap-3 overflow-y-auto overflow-x-hidden pr-1">
            {editor.selection.entity === "none" ? (
              <>
                <PanelCard title="Tool guidance" hideHeader>
                  <div className="grid gap-2.5">
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200">
                      <span className="text-xs font-medium text-slate-500">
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
                            editor.draftPoints.length >= 1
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
                            editor.draftPoints.length >= 1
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
                        disabled={editor.draftPoints.length < 1}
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
                  </PanelCard>
                ) : null}
              </>
            ) : null}

            {editor.selectedNode ? (
              <>
                <PanelCard
                  title="Node"
                  subtitle={
                    nodeKindLabels[editor.selectedNode.kind] ??
                    editor.selectedNode.kind
                  }
                >
                  {editor.selectedNode.kind === "poi" ? (
                    <>
                      <Field label="Label">
                        <input
                          className={inputClassName}
                          value={editor.selectedNode.data.label}
                          placeholder="e.g. Main reception"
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

                      <Field label="Category">
                        <input
                          className={inputClassName}
                          value={editor.selectedNode.data.category ?? ""}
                          placeholder="Optional — e.g. office, lab"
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

                      <KeywordsField
                        nodeId={editor.selectedNode.id}
                        keywords={editor.selectedNode.data.keywords}
                        onChange={(keywords) =>
                          editor.updateSelectedNode((node) =>
                            node.kind === "poi"
                              ? {
                                  ...node,
                                  data: {
                                    ...node.data,
                                    keywords,
                                  },
                                }
                              : node,
                          )
                        }
                      />
                    </>
                  ) : null}

                  {editor.selectedNode.kind === "portal" ? (
                    <>
                      <Field label="Portal type">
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
                      <Field label="Label (editor only)">
                        <input
                          className={inputClassName}
                          value={editor.selectedNode.data.label ?? ""}
                          placeholder="e.g. North Elevator"
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editor.updateSelectedNode((node) =>
                              node.kind === "portal"
                                ? {
                                    ...node,
                                    data: {
                                      ...node.data,
                                      // Keep the raw value while typing so spaces work.
                                      label: event.target.value || undefined,
                                    },
                                  }
                                : node,
                            )
                          }
                          onBlur={(event) =>
                            editor.updateSelectedNode((node) =>
                              node.kind === "portal"
                                ? {
                                    ...node,
                                    data: {
                                      ...node.data,
                                      // Trim on blur (when user leaves the field).
                                      label:
                                        event.target.value.trim() || undefined,
                                    },
                                  }
                                : node,
                            )
                          }
                        />
                      </Field>
                    </>
                  ) : null}

                  <label className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-900">
                      Has QR code
                    </span>
                    <input
                      type="checkbox"
                      checked={editor.selectedNode.hasQr ?? false}
                      onChange={() =>
                        editor.updateSelectedNode((node) => ({
                          ...node,
                          hasQr: !(node.hasQr ?? false),
                        }))
                      }
                    />
                  </label>

                  <div className="flex flex-wrap gap-2 border-t border-slate-200/70 pt-3">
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

                {editor.selectedNode.kind === "portal" ? (
                  <PortalConnections node={editor.selectedNode} />
                ) : null}

                {editor.selectedNode.hasQr ? (
                  <QrExportCard
                    buildingId={editor.map.buildingId}
                    floorId={editor.map.floorId}
                    nodeId={editor.selectedNode.id}
                    label={
                      editor.selectedNode.kind === "poi"
                        ? editor.selectedNode.data.label
                        : editor.selectedNode.kind === "portal"
                          ? editor.selectedNode.data.portalKind
                          : undefined
                    }
                    isPersisted={!editor.selectedNode.id.endsWith("-temp")}
                  />
                ) : null}
              </>
            ) : null}

            {editor.selectedEdge ? (
              <PanelCard title="Edge" subtitle="Connection">
                <Readout
                  label="Distance"
                  value={formatDistance(editor.selectedEdge.distanceMeters)}
                />

                <div className="border-t border-slate-200/70 pt-3">
                  <InspectorActionButton
                    tone="danger"
                    icon="delete"
                    onClick={editor.deleteSelection}
                  >
                    Delete
                  </InspectorActionButton>
                </div>
              </PanelCard>
            ) : null}

            {editor.selectedWall ? (
              <PanelCard title="Wall" subtitle="Wall segment">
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
              <PanelCard title="Room">
                <Field label="Name">
                  <input
                    className={inputClassName}
                    value={editor.selectedRoom.name}
                    placeholder="e.g. Conference room"
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      editor.updateSelectedRoom((room) => ({
                        ...room,
                        name: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Readout
                  label="Size"
                  value={`${editor.selectedRoom.sizeM2.toFixed(2)} m²`}
                />

                <div className="border-t border-slate-200/70 pt-3">
                  <InspectorActionButton
                    tone="danger"
                    icon="delete"
                    onClick={editor.deleteSelection}
                  >
                    Delete
                  </InspectorActionButton>
                </div>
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
