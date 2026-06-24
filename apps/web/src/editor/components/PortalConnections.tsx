import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { PortalNode } from "@indoor/map-types";
import { useEditorContext } from "../context/EditorContext";
import { PanelCard } from "../../components/ui/PanelCard";
import { InspectorActionButton } from "./InspectorActionButton";

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15";

const labelClassName =
  "text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-slate-500";

/** Human-readable display name for a portal node. Label takes priority; falls back to type + short id. */
const portalDisplayName = (portal: PortalNode): string =>
  portal.data.label
    ? `${portal.data.label} (${portal.data.portalKind})`
    : `${portal.data.portalKind} · ${portal.id.slice(-6)}`;

export const PortalConnections = ({ node }: { node: PortalNode }) => {
  const { map, floors, fetchFloorPortals, createPortalLink, removePortalLink } =
    useEditorContext();

  const otherFloors = floors.filter((floor) => floor.id !== map.floorId);
  const floorNameById = new Map(floors.map((floor) => [floor.id, floor.name]));

  // Cross-floor edges referencing this portal.
  const connections = map.edges
    .filter(
      (edge) =>
        edge.kind === "portal" &&
        (edge.fromNodeId === node.id || edge.toNodeId === node.id),
    )
    .map((edge) => ({
      edgeId: edge.id,
      partnerFloorId: edge.floorIds.find((id) => id !== map.floorId) ?? "",
      partnerNodeId:
        edge.fromNodeId === node.id ? edge.toNodeId : edge.fromNodeId,
    }));

  // Cache fetched portals by floorId so we can show labels for existing connections.
  const [partnerPortalCache, setPartnerPortalCache] = useState<
    Map<string, PortalNode[]>
  >(new Map());

  // Eagerly fetch portals for all floors that are already connected, so labels
  // are visible immediately without requiring the user to open the dropdown.
  const connectedFloorKey = connections.map((c) => c.partnerFloorId).join(",");
  useEffect(() => {
    const floorIds = [
      ...new Set(connections.map((c) => c.partnerFloorId)),
    ].filter(Boolean);
    floorIds.forEach(async (floorId) => {
      if (partnerPortalCache.has(floorId)) return;
      try {
        const portals = await fetchFloorPortals(floorId);
        setPartnerPortalCache((prev) => new Map(prev).set(floorId, portals));
      } catch {
        // Fallback: show raw id
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectedFloorKey]);

  const getPartnerLabel = (
    partnerFloorId: string,
    partnerNodeId: string,
  ): string => {
    const portals = partnerPortalCache.get(partnerFloorId);
    const portal = portals?.find((p) => p.id === partnerNodeId);
    return portal ? portalDisplayName(portal) : `…${partnerNodeId.slice(-6)}`;
  };

  const [targetFloorId, setTargetFloorId] = useState("");
  const [targetPortals, setTargetPortals] = useState<PortalNode[]>([]);
  const [selectedPortalId, setSelectedPortalId] = useState("");
  const [loadingPortals, setLoadingPortals] = useState(false);
  // Guards against an earlier floor's fetch resolving after a later selection.
  const requestRef = useRef(0);

  const handleTargetFloorChange = async (floorId: string) => {
    setTargetFloorId(floorId);
    setSelectedPortalId("");
    setTargetPortals([]);
    if (!floorId) return;

    const requestId = ++requestRef.current;
    setLoadingPortals(true);
    try {
      const portals = await fetchFloorPortals(floorId);
      if (requestId !== requestRef.current) return;
      setTargetPortals(portals);
      // Also cache for the existing-connections labels
      setPartnerPortalCache((prev) => new Map(prev).set(floorId, portals));
      setSelectedPortalId(portals[0]?.id ?? "");
    } catch (error) {
      if (requestId === requestRef.current) setTargetPortals([]);
      console.error("Failed to load portals:", error);
    } finally {
      if (requestId === requestRef.current) setLoadingPortals(false);
    }
  };

  const handleConnect = () => {
    if (!targetFloorId || !selectedPortalId) return;
    createPortalLink(node.id, targetFloorId, selectedPortalId);
    requestRef.current++;
    setTargetFloorId("");
    setSelectedPortalId("");
    setTargetPortals([]);
  };

  return (
    <PanelCard
      title="Floor connections"
      subtitle="Link this portal to portals on other floors"
    >
      {connections.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
          <span aria-hidden>⚠</span>
          <span>Not connected to any floor yet.</span>
        </div>
      ) : (
        <ul className="grid gap-1.5">
          {connections.map((connection) => (
            <li
              key={connection.edgeId}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">
                  {floorNameById.get(connection.partnerFloorId) ??
                    connection.partnerFloorId ??
                    "Unknown floor"}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {getPartnerLabel(
                    connection.partnerFloorId,
                    connection.partnerNodeId,
                  )}
                </p>
              </div>
              <InspectorActionButton
                tone="danger"
                icon="link_off"
                onClick={() => removePortalLink(connection.edgeId)}
              >
                Unlink
              </InspectorActionButton>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <p className={labelClassName}>Add connection</p>
        {otherFloors.length === 0 ? (
          <p className="text-xs text-slate-500">
            No other floors to connect to.
          </p>
        ) : (
          <>
            <select
              className={inputClassName}
              value={targetFloorId}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                handleTargetFloorChange(event.target.value)
              }
            >
              <option value="">Select a floor…</option>
              {otherFloors.map((floor) => (
                <option key={floor.id} value={floor.id}>
                  {floor.name} (L{floor.level})
                </option>
              ))}
            </select>

            {targetFloorId ? (
              loadingPortals ? (
                <p className="text-xs text-slate-500">Loading portals…</p>
              ) : targetPortals.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No portals on that floor.
                </p>
              ) : (
                <select
                  className={inputClassName}
                  value={selectedPortalId}
                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                    setSelectedPortalId(event.target.value)
                  }
                >
                  {targetPortals.map((portal) => (
                    <option key={portal.id} value={portal.id}>
                      {portalDisplayName(portal)}
                    </option>
                  ))}
                </select>
              )
            ) : null}

            <InspectorActionButton
              tone="primary"
              icon="link"
              onClick={handleConnect}
              disabled={!targetFloorId || !selectedPortalId || loadingPortals}
            >
              Connect
            </InspectorActionButton>
          </>
        )}
      </div>
    </PanelCard>
  );
};
