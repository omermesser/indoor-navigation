import { useState, useRef, useCallback } from "react";
import type {
  ID,
  MapNode,
  MapEdge,
  Wall,
  Room,
  FloorMap,
} from "@indoor/map-types";
import { api } from "../../api/client";
import type { Selection } from "../types";

export type SyncStatus = "idle" | "saving" | "error";

export type EntityType = "node" | "edge" | "wall" | "room";

interface MapSyncOptions {
  setMap: (update: (current: FloorMap) => FloorMap) => void;
  setSelectionState: (update: (current: Selection) => Selection) => void;
}

export function useMapSync({ setMap, setSelectionState }: MapSyncOptions) {
  const [pendingSaves, setPendingSaves] = useState(0);
  const [hasError, setHasError] = useState(false);

  const syncStatus: SyncStatus = hasError
    ? "error"
    : pendingSaves > 0
      ? "saving"
      : "idle";

  const pendingCreates = useRef<Map<ID, Promise<any>>>(new Map());
  const entityTimeouts = useRef<Map<ID, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const trackSave = useCallback(<T>(promise: Promise<T>): Promise<T> => {
    setPendingSaves((prev) => prev + 1);
    return promise
      .catch((err) => {
        setHasError(true);
        console.error("Sync error:", err);
        throw err;
      })
      .finally(() => {
        setPendingSaves((prev) => Math.max(0, prev - 1));
      });
  }, []);

  const migrateTimeouts = useCallback((tempId: ID, realId: ID) => {
    const timeout = entityTimeouts.current.get(tempId);
    if (timeout) {
      entityTimeouts.current.delete(tempId);
      entityTimeouts.current.set(realId, timeout);
    }
  }, []);

  const reconcileId = useCallback(
    (
      tempId: ID,
      savedEntity: MapNode | MapEdge | Wall | Room,
      entityType: EntityType,
    ) => {
      setMap((current) => {
        const next = { ...current };

        if (entityType === "node") {
          next.nodes = next.nodes.map((n) =>
            n.id === tempId ? { ...n, id: savedEntity.id } : n,
          );
          const realId = savedEntity.id;
          next.edges = next.edges.map((e) =>
            e.fromNodeId === tempId || e.toNodeId === tempId
              ? {
                  ...e,
                  fromNodeId: e.fromNodeId === tempId ? realId : e.fromNodeId,
                  toNodeId: e.toNodeId === tempId ? realId : e.toNodeId,
                }
              : e,
          );
          next.rooms = next.rooms.map((r) =>
            r.entryNodeIds.includes(tempId)
              ? {
                  ...r,
                  entryNodeIds: r.entryNodeIds.map((id) =>
                    id === tempId ? realId : id,
                  ),
                }
              : r,
          );
        } else if (entityType === "edge") {
          next.edges = next.edges.map((e) =>
            e.id === tempId ? { ...e, id: savedEntity.id } : e,
          );
        } else if (entityType === "wall") {
          next.walls = next.walls.map((w) =>
            w.id === tempId ? { ...w, id: savedEntity.id } : w,
          );
        } else if (entityType === "room") {
          next.rooms = next.rooms.map((r) =>
            r.id === tempId ? { ...r, id: savedEntity.id } : r,
          );
        }

        return next;
      });

      // Cleanup and migration
      pendingCreates.current.delete(tempId);
      migrateTimeouts(tempId, savedEntity.id);

      setSelectionState((current) => {
        if (
          current.entity !== "none" &&
          current.entity === entityType &&
          current.id === tempId
        ) {
          return { ...current, id: savedEntity.id };
        }
        return current;
      });
    },
    [setMap, setSelectionState, migrateTimeouts],
  );

  const syncDelete = useCallback(
    (id: ID, apiCall: (id: ID) => Promise<any>) => {
      // 1. Clear any pending update timers for this ID
      const existingTimeout = entityTimeouts.current.get(id);
      if (existingTimeout) {
        clearTimeout(existingTimeout);
        entityTimeouts.current.delete(id);
      }

      // 2. If it's a temp ID, check if it's currently being created
      if (id.toString().endsWith("-temp")) {
        const creationPromise = pendingCreates.current.get(id);

        // Tell the creation handler to stop (by removing from map)
        pendingCreates.current.delete(id);

        // If it was in-flight, wait for the ID to arrive and then delete it
        if (creationPromise) {
          creationPromise
            .then((saved) => apiCall(saved.id))
            .catch(() => {}); // Creation failed anyway
        }
        return;
      }

      // 3. Otherwise, tell the server normally
      trackSave(apiCall(id)).catch(console.error);
    },
    [trackSave],
  );

  const syncCreation = useCallback(
    (type: EntityType, tempId: ID, factory: () => Promise<any>) => {
      // 1. Register immediately to prevent race conditions in the async factory
      pendingCreates.current.set(tempId, Promise.resolve() as any);

      const promise = trackSave(factory())
        .then((saved) => {
          // If it was deleted while we were waiting, don't reconcile
          if (!pendingCreates.current.has(tempId)) return saved;

          reconcileId(tempId, saved, type);
          return saved;
        })
        .catch((err) => {
          pendingCreates.current.delete(tempId);
          console.error(err);
          throw err;
        });

      // 2. Update with the actual tracked promise
      pendingCreates.current.set(tempId, promise);
    },
    [trackSave, reconcileId],
  );

  /**
   * Specialized sync for edges because they always depend on two nodes.
   */
  const syncEdge = useCallback(
    (
      tempId: ID,
      edge: MapEdge,
      createFn: (edge: MapEdge) => Promise<MapEdge>,
    ) => {
      syncCreation("edge", tempId, async () => {
        const fromPromise = pendingCreates.current.get(edge.fromNodeId);
        const toPromise = pendingCreates.current.get(edge.toNodeId);

        let finalEdge = edge;

        if (fromPromise || toPromise) {
          const [savedFrom, savedTo] = await Promise.all([
            fromPromise || Promise.resolve({ id: edge.fromNodeId }),
            toPromise || Promise.resolve({ id: edge.toNodeId }),
          ]);
          finalEdge = {
            ...edge,
            fromNodeId: savedFrom.id,
            toNodeId: savedTo.id,
          };
        }

        // Safeguard: Now always safe because syncCreation registered us before calling this block
        if (!pendingCreates.current.has(tempId)) {
          return new Promise(() => {});
        }

        return await createFn(finalEdge);
      });
    },
    [syncCreation],
  );

  const syncEntity = useCallback(
    (
      type: EntityType,
      entity: MapNode | MapEdge | Wall | Room,
      debounceMs: number = 400,
    ) => {
      const id = entity.id;
      const existing = entityTimeouts.current.get(id);
      if (existing) clearTimeout(existing);

      const creationPromise = id.toString().endsWith("-temp")
        ? pendingCreates.current.get(id)
        : null;

      const timeoutId = setTimeout(async () => {
        let entityToSave = entity;
        if (creationPromise) {
          try {
            const saved = await creationPromise;
            entityToSave = { ...entity, id: saved.id } as any;
          } catch (e) {
            return;
          }
        }

        if (type === "node") {
          trackSave(api.updateNode(entityToSave as MapNode)).catch(
            console.error,
          );
        } else if (type === "edge") {
          trackSave(api.updateEdge(entityToSave as MapEdge)).catch(
            console.error,
          );
        } else if (type === "wall") {
          trackSave(api.updateWall(entityToSave as Wall)).catch(console.error);
        } else if (type === "room") {
          trackSave(api.updateRoom(entityToSave as Room)).catch(console.error);
        }

        entityTimeouts.current.delete(entityToSave.id);
      }, debounceMs);

      entityTimeouts.current.set(id, timeoutId);
    },
    [trackSave],
  );

  return {
    syncStatus,
    trackSave,
    syncCreation,
    syncEdge,
    syncEntity,
    syncDelete,
  };
}
