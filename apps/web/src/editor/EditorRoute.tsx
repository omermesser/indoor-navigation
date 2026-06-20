import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import type { Building } from "@indoor/map-types";
import { api } from "../api/client";
import { Editor } from "./Editor";

// What the most recent lookup resolved, tagged with the building id it was for,
// so a stale result (after the param changes) is ignored without a synchronous
// reset inside the effect.
type Resolved = { id: string; building: Building | null };

/**
 * Resolves the building from the URL and confirms the current user owns it
 * before mounting the editor. A non-owned (or unknown) id redirects to the
 * dashboard — without this, editing someone else's map would just 403 on every
 * background save. Reads ownership from the user's own building list.
 */
export const EditorRoute = () => {
  const { buildingId } = useParams<{ buildingId: string }>();
  const [resolved, setResolved] = useState<Resolved | null>(null);

  useEffect(() => {
    if (!buildingId) return;
    let cancelled = false;
    api
      .fetchMyBuildings()
      .then((buildings) => {
        if (cancelled) return;
        const building = buildings.find((b) => b.id === buildingId) ?? null;
        setResolved({ id: buildingId, building });
      })
      .catch(() => {
        if (!cancelled) setResolved({ id: buildingId, building: null });
      });
    return () => {
      cancelled = true;
    };
  }, [buildingId]);

  if (!buildingId) {
    return <Navigate to="/" replace />;
  }

  // Still resolving this id (initial load, or the param just changed).
  if (!resolved || resolved.id !== buildingId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-medium text-slate-500">
        Loading…
      </div>
    );
  }

  if (!resolved.building) {
    return <Navigate to="/" replace />;
  }

  return <Editor building={resolved.building} />;
};
