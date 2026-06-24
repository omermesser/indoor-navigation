import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Building, BuildingPreview } from "@indoor/map-types";
import { api, getApiErrorCode } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Logo } from "../components/ui/Logo";
import { MapCard, type MapCardDraft } from "./MapCard";
import { NewMapCard } from "./NewMapCard";

const emptyDraft: MapCardDraft = { name: "", code: "", address: "" };

const normalizeName = (value: string) => value.trim().toLowerCase();

export const DashboardScreen = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  // Graph previews, keyed by building id. Loaded separately so they never block
  // the card list; cards show the glyph fallback until their preview arrives.
  const [previews, setPreviews] = useState<Map<string, BuildingPreview>>(
    new Map(),
  );

  // Exactly one card is mutable at a time: either an existing map (editingId) or
  // a brand-new draft (isCreating). They share one draft + error block.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState<MapCardDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  // Server-reported field errors (cleared as the user edits).
  const [nameError, setNameError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [formError, setFormError] = useState("");

  // Delete confirmation lives in a dialog (no native confirm/alert).
  const [pendingDelete, setPendingDelete] = useState<Building | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .fetchMyBuildings()
      .then((list) => {
        if (cancelled) return;
        setBuildings(list);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    // Previews load independently; a failure just leaves the glyph fallback.
    api
      .fetchMyBuildingPreviews()
      .then((list) => {
        if (cancelled) return;
        setPreviews(new Map(list.map((p) => [p.buildingId, p])));
      })
      .catch(() => {
        /* glyph fallback covers this */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const trimmedName = draft.name.trim();
  const trimmedCode = draft.code.trim();
  // Live, client-side guard: the user already owns another map with this name.
  // The server enforces this too (NAME_ALREADY_EXISTS); catching it here gives
  // instant feedback and disables save before a round-trip.
  const duplicateName = useMemo(
    () =>
      trimmedName.length > 0 &&
      buildings.some(
        (b) =>
          b.id !== editingId &&
          normalizeName(b.name) === normalizeName(trimmedName),
      ),
    [buildings, editingId, trimmedName],
  );
  
  const codeTooShort = trimmedCode.length > 0 && trimmedCode.length < 3;
  
  const nameMessage = nameError;
  const activeCodeError = codeError;
    
  const canSave = !saving;

  const resetDraft = () => {
    setEditingId(null);
    setIsCreating(false);
    setDraft(emptyDraft);
    setNameError("");
    setCodeError("");
    setFormError("");
    setSaving(false);
  };

  const startCreate = () => {
    setEditingId(null);
    setIsCreating(true);
    setDraft(emptyDraft);
    setNameError("");
    setCodeError("");
    setFormError("");
  };

  const startEdit = (building: Building) => {
    setIsCreating(false);
    setEditingId(building.id);
    setDraft({
      name: building.name,
      code: building.code ?? "",
      address: building.address ?? "",
    });
    setNameError("");
    setCodeError("");
    setFormError("");
  };

  const changeDraft = (patch: Partial<MapCardDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    if ("name" in patch) setNameError("");
    if ("code" in patch) setCodeError("");
    setFormError("");
  };

  const applyApiError = (error: unknown) => {
    const code = getApiErrorCode(error);
    if (code === "NAME_ALREADY_EXISTS") {
      setNameError("You already have a map with this name.");
    } else if (code === "CODE_ALREADY_EXISTS") {
      setCodeError("This code is already used by another map.");
    } else {
      setFormError("Something went wrong. Please try again.");
    }
  };

  const save = async () => {
    if (!canSave) return;
    
    setNameError("");
    setCodeError("");
    setFormError("");
    
    if (!trimmedName) {
      setNameError("Map name is required.");
      return;
    }
    if (duplicateName) {
      setNameError("You already have a map with this name.");
      return;
    }
    if (codeTooShort) {
      setCodeError("Code must be at least 3 characters.");
      return;
    }
    
    const payload = {
      name: trimmedName,
      code: draft.code.trim() || undefined,
      address: draft.address.trim() || undefined,
    };
    setSaving(true);
    try {
      if (isCreating) {
        const created = await api.createBuilding(payload);
        setBuildings((prev) => [created, ...prev]);
      } else if (editingId) {
        const updated = await api.updateBuilding(editingId, payload);
        setBuildings((prev) =>
          prev.map((b) => (b.id === updated.id ? updated : b)),
        );
      }
      resetDraft();
    } catch (error) {
      applyApiError(error);
      setSaving(false);
    }
  };

  const requestDelete = (building: Building) => {
    setDeleteError("");
    setPendingDelete(building);
  };

  const cancelDelete = () => {
    if (deleting) return;
    setPendingDelete(null);
    setDeleteError("");
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setDeleting(true);
    setDeleteError("");
    try {
      await api.deleteBuilding(target.id);
      setBuildings((prev) => prev.filter((b) => b.id !== target.id));
      setPendingDelete(null);
      resetDraft();
    } catch (error) {
      console.error("Failed to delete map:", error);
      setDeleteError("Couldn't delete this map. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-900">
      <header className="flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
        <Logo className="h-7" />
        <div className="flex items-center gap-2">
          {user ? (
            <span
              className="hidden max-w-40 truncate text-xs font-medium text-slate-500 sm:inline"
              title={user.email}
            >
              {user.fullName}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => {
              void logout();
            }}
            title="Log out"
            aria-label="Log out"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 outline-none transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-brand-500/40"
          >
            <span
              className="material-symbols-outlined leading-none"
              style={{ fontSize: "20px" }}
            >
              logout
            </span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          My maps
        </h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">
          Click a map to open it, or start a new one. Hover a card and use the
          pencil to rename or remove it.
        </p>

        {status === "loading" ? (
          <p className="py-16 text-center text-sm text-slate-500">Loading…</p>
        ) : status === "error" ? (
          <p className="py-16 text-center text-sm text-rose-600">
            Couldn't load your maps. Please refresh.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <li>
              {isCreating ? (
                <MapCard
                  mode="edit"
                  isCreate
                  draft={draft}
                  nameMessage={nameMessage}
                  codeError={activeCodeError}
                  formError={formError}
                  canSave={canSave}
                  saving={saving}
                  onChangeDraft={changeDraft}
                  onSave={() => void save()}
                  onCancel={resetDraft}
                />
              ) : (
                <NewMapCard onClick={startCreate} />
              )}
            </li>
            {buildings.map((building) => {
              const editing = editingId === building.id;
              return (
                <li key={building.id}>
                  <MapCard
                    mode={editing ? "edit" : "view"}
                    building={building}
                    preview={previews.get(building.id)}
                    draft={editing ? draft : emptyDraft}
                    nameMessage={editing ? nameMessage : ""}
                    codeError={editing ? activeCodeError : ""}
                    formError={editing ? formError : ""}
                    canSave={editing ? canSave : false}
                    saving={editing ? saving : false}
                    onOpen={() => navigate(`/editor/${building.id}`)}
                    onStartEdit={() => startEdit(building)}
                    onChangeDraft={changeDraft}
                    onSave={() => void save()}
                    onCancel={resetDraft}
                    onDelete={() => requestDelete(building)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete map?"
        message={`"${pendingDelete?.name ?? ""}" and all of its floors and map data will be permanently deleted.`}
        confirmLabel="Delete"
        busyLabel="Deleting…"
        busy={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onCancel={cancelDelete}
      />
    </div>
  );
};
