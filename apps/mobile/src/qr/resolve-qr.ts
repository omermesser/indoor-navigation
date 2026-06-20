import { parseQrUrl } from "@indoor/map-types";

import { fetchFloorMap } from "@/src/api/maps-client";
import { loadCachedFloor } from "@/src/hooks/use-map-bootstrap";
import type { SelectedPlace } from "@/src/context/selected-place-context";

export type ResolveResult =
  | { ok: true; place: SelectedPlace }
  | { ok: false; reason: "invalid" | "offline" };

/**
 * Turn a scanned QR value into a navigation start.
 * - `invalid`: not an indoornav QR, or the node it points at doesn't exist / has no QR.
 * - `offline`: the target floor isn't cached and the network fetch failed.
 *
 * Reads the per-floor cache that `useMapBootstrap` fills on startup, so a scan
 * resolves offline; only falls back to the network when the floor isn't cached.
 */
export async function resolveScannedValue(raw: string): Promise<ResolveResult> {
  const parts = parseQrUrl(raw);
  if (!parts) {
    return { ok: false, reason: "invalid" };
  }

  const { buildingId, floorId, nodeId } = parts;

  let floorMap = await loadCachedFloor(floorId);
  if (!floorMap) {
    try {
      floorMap = await fetchFloorMap(floorId);
    } catch {
      return { ok: false, reason: "offline" };
    }
  }

  const node = floorMap.nodes.find((n) => n.id === nodeId);
  if (!node || !node.hasQr) {
    return { ok: false, reason: "invalid" };
  }

  const name =
    node.kind === "poi"
      ? node.data.label
      : node.kind === "portal"
        ? node.data.portalKind
        : "Scanned location";

  return {
    ok: true,
    place: {
      id: nodeId,
      kind: "qr",
      buildingId,
      floorId,
      nodeId,
      name,
    },
  };
}
