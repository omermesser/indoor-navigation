import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Floor } from "@indoor/map-types";
import type { FloorInput } from "../context/EditorProvider";
import { useEditorContext } from "../context/EditorContext";
import { ActionButton } from "../../components/ui/ActionButton";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Logo } from "../../components/ui/Logo";
import { cn } from "../../utils/cn";
import { useAuth } from "../../auth/AuthContext";

// ─── shared field styles ────────────────────────────────────────────────────
const fieldClassName =
  "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15";

const fieldLabelClassName =
  "text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-slate-500";

// ─── panel mode ─────────────────────────────────────────────────────────────
type PanelMode = "closed" | "list" | "add" | "edit";

// ─── component ──────────────────────────────────────────────────────────────
export const EditorTopBar = () => {
  const {
    building,
    map,
    floors,
    loadFloor,
    createFloor,
    deleteFloor,
    updateFloor,
    syncStatus,
    isLoading,
  } = useEditorContext();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // ── panel state machine ──────────────────────────────────────────────────
  const [panelMode, setPanelMode] = useState<PanelMode>("closed");
  const panelModeRef = useRef<PanelMode>(panelMode);
  useEffect(() => {
    panelModeRef.current = panelMode;
  }, [panelMode]);
  const [editFloor, setEditFloor] = useState<Floor | null>(null);

  // ── shared form fields ───────────────────────────────────────────────────
  const [formName, setFormName] = useState("");
  const [formLevel, setFormLevel] = useState("");
  const [formMpp, setFormMpp] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // ── delete dialog ────────────────────────────────────────────────────────
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const nameInputRef = useRef<HTMLInputElement>(null);
  const currentFloor = floors.find((f) => f.id === map.floorId);
  const canDelete = floors.length > 1;
  const pendingFloor = floors.find((f) => f.id === pendingDeleteId);

  // Parsed level for validation
  const parsedLevel = Number(formLevel);
  const levelValid = formLevel.trim() !== "" && Number.isFinite(parsedLevel);
  const levelConflict =
    levelValid &&
    floors.some(
      (f) =>
        f.level === parsedLevel &&
        // When editing, ignore the floor currently being edited
        f.id !== editFloor?.id,
    );

  const parsedMpp = Number(formMpp);
  const mppValid = Number.isFinite(parsedMpp) && parsedMpp > 0;

  const formDisabled =
    !formName.trim() || !levelValid || levelConflict || !mppValid;

  // Focus name input when form opens
  useEffect(() => {
    if (panelMode === "add" || panelMode === "edit") {
      setTimeout(() => nameInputRef.current?.focus(), 0);
    }
  }, [panelMode]);

  // ── panel helpers ────────────────────────────────────────────────────────
  const closePanel = () => {
    setPanelMode("closed");
    setEditFloor(null);
    setFormError("");
  };

  const openList = () => {
    setPanelMode("list");
    setEditFloor(null);
    setFormError("");
  };

  const openAdd = () => {
    const nextLevel = floors.reduce((max, f) => Math.max(max, f.level), 0) + 1;
    setFormName(`Floor ${nextLevel}`);
    setFormLevel(String(nextLevel));
    setFormMpp(String(map.metersPerPixel));
    setFormError("");
    setPanelMode("add");
  };

  const openEdit = (floor: Floor) => {
    setEditFloor(floor);
    setFormName(floor.name);
    setFormLevel(String(floor.level));
    setFormMpp(String(floor.metersPerPixel));
    setFormError("");
    setPanelMode("edit");
  };

  // ── form submit ──────────────────────────────────────────────────────────
  const submitForm = async () => {
    if (formDisabled || saving) return;
    setSaving(true);
    setFormError("");

    const patch: Partial<FloorInput> = {
      name: formName.trim(),
      level: parsedLevel,
      metersPerPixel: parsedMpp,
    };

    try {
      if (panelMode === "add") {
        await createFloor(patch as FloorInput);
      } else if (panelMode === "edit" && editFloor) {
        await updateFloor(editFloor.id, patch);
      }
      if (panelModeRef.current !== "closed") {
        openList();
      }
    } catch {
      if (panelModeRef.current !== "closed") {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  // ── delete ───────────────────────────────────────────────────────────────
  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    const targetId = pendingDeleteId;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteFloor(targetId);
      setPendingDeleteId(null);
    } catch {
      setDeleteError("Couldn't delete this floor. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const iconButton =
    "inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 outline-none transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-40";

  const isPanelOpen = panelMode !== "closed";

  return (
    <header className="relative flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 text-sm text-slate-700">
      {/* ── Left: logo + building name + floor switcher ── */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => navigate("/")}
          title="Back to my maps"
          aria-label="Back to my maps"
          className="flex shrink-0 items-center rounded-lg outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-brand-500/40"
        >
          <Logo className="h-7" />
        </button>

        <div className="h-5 w-px bg-slate-200" />

        <div className="flex items-center gap-2 max-w-64" title={building.name}>
          <span className="truncate text-base font-bold tracking-tight text-slate-800">
            {building.name}
          </span>
          {building.code && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono font-medium text-slate-500 border border-slate-200 uppercase whitespace-nowrap">
              {building.code}
            </span>
          )}
        </div>

        {/* Floor switcher + panel */}
        <div className="relative">
          {/* Trigger button */}
          <button
            type="button"
            onClick={() => (isPanelOpen ? closePanel() : openList())}
            disabled={isLoading || saving}
            aria-haspopup="menu"
            aria-expanded={isPanelOpen}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 shadow-sm outline-none transition hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span
              className="material-symbols-outlined leading-none text-brand-600"
              style={{ fontSize: "18px" }}
            >
              layers
            </span>
            <span className="max-w-40 truncate">
              {currentFloor
                ? `${currentFloor.name} · L${currentFloor.level}`
                : isLoading
                  ? "Loading…"
                  : map.name}
            </span>
            {!isPanelOpen && saving ? (
              <svg
                className="h-[18px] w-[18px] animate-spin text-brand-600"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <span
                className="material-symbols-outlined leading-none text-slate-400"
                style={{ fontSize: "18px" }}
              >
                {isPanelOpen ? "expand_less" : "expand_more"}
              </span>
            )}
          </button>

          {/* Backdrop */}
          {isPanelOpen ? (
            <button
              type="button"
              aria-hidden
              tabIndex={-1}
              className="fixed inset-0 z-10 cursor-default"
              onClick={closePanel}
            />
          ) : null}

          {/* Panel — always same position, content swaps */}
          {isPanelOpen ? (
            <div
              role={panelMode === "list" ? "menu" : "dialog"}
              className="absolute left-0 top-full z-20 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl ring-1 ring-slate-950/5"
            >
              {/* ── LIST VIEW ── */}
              {panelMode === "list" ? (
                <>
                  <ul className="grid gap-0.5">
                    {floors.map((floor) => {
                      const active = floor.id === map.floorId;
                      return (
                        <li key={floor.id} className="flex items-center gap-1">
                          {/* Floor select button */}
                          <button
                            type="button"
                            onClick={() => {
                              loadFloor(floor.id);
                              closePanel();
                            }}
                            className={cn(
                              "flex flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-slate-50",
                              active
                                ? "font-semibold text-brand-700"
                                : "text-slate-700",
                            )}
                          >
                            <span
                              className="material-symbols-outlined leading-none text-brand-600"
                              style={{
                                fontSize: "18px",
                                visibility: active ? "visible" : "hidden",
                              }}
                            >
                              check
                            </span>
                            <span className="flex-1 truncate">
                              {floor.name}
                            </span>
                            <span className="text-xs font-medium text-slate-400">
                              L{floor.level}
                            </span>
                          </button>

                          {/* Edit button → opens edit form */}
                          <button
                            type="button"
                            aria-label={`Edit ${floor.name}`}
                            onClick={() => openEdit(floor)}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 outline-none transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-brand-500/40"
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: "18px" }}
                            >
                              edit
                            </span>
                          </button>

                          {/* Delete button */}
                          <button
                            type="button"
                            aria-label={`Delete ${floor.name}`}
                            disabled={!canDelete}
                            onClick={() => {
                              setDeleteError("");
                              setPendingDeleteId(floor.id);
                              closePanel();
                            }}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 outline-none transition hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-red-500/30 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: "18px" }}
                            >
                              delete
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="my-1 h-px bg-slate-100" />

                  <button
                    type="button"
                    onClick={openAdd}
                    disabled={isLoading}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-slate-700 outline-none transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-500/40 disabled:opacity-50"
                  >
                    <span
                      className="material-symbols-outlined leading-none text-brand-600"
                      style={{ fontSize: "18px" }}
                    >
                      add
                    </span>
                    Add floor
                  </button>
                </>
              ) : null}

              {/* ── ADD / EDIT FORM VIEW ── */}
              {panelMode === "add" || panelMode === "edit" ? (
                <div className="p-1.5">
                  {/* Form header with back button */}
                  <div className="mb-3 flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Back to floor list"
                      onClick={openList}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 outline-none transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-brand-500/40"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: "18px" }}
                      >
                        arrow_back
                      </span>
                    </button>
                    <p className="text-sm font-semibold text-slate-900">
                      {panelMode === "add"
                        ? "New floor"
                        : `Edit "${editFloor?.name}"`}
                    </p>
                  </div>

                  <div className="grid gap-2.5">
                    {/* Name */}
                    <label className="grid gap-1">
                      <span className={fieldLabelClassName}>Name</span>
                      <input
                        ref={nameInputRef}
                        className={fieldClassName}
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Floor 4"
                        disabled={saving}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void submitForm();
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            openList();
                          }
                        }}
                      />
                    </label>

                    {/* Level + Meters/px */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="grid gap-1">
                        <span className={fieldLabelClassName}>Level</span>
                        <input
                          className={cn(
                            fieldClassName,
                            levelConflict &&
                              "border-red-400 focus:border-red-500 focus:ring-red-500/15",
                          )}
                          type="number"
                          step="1"
                          value={formLevel}
                          onChange={(e) => setFormLevel(e.target.value)}
                          disabled={saving}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void submitForm();
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              openList();
                            }
                          }}
                        />
                      </label>
                      <label className="grid gap-1">
                        <span className={fieldLabelClassName}>Meters / px</span>
                        <input
                          className={fieldClassName}
                          type="number"
                          step="0.001"
                          min="0"
                          value={formMpp}
                          onChange={(e) => setFormMpp(e.target.value)}
                          disabled={saving}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void submitForm();
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              openList();
                            }
                          }}
                        />
                      </label>
                    </div>

                    {/* Validation / error messages */}
                    {levelConflict ? (
                      <p className="text-xs text-red-600">
                        Level {parsedLevel} already exists.
                      </p>
                    ) : formError ? (
                      <p className="text-xs text-red-600">{formError}</p>
                    ) : null}

                    {/* Actions */}
                    <div className="mt-1 flex justify-end gap-2">
                      <ActionButton
                        variant="ghost"
                        size="sm"
                        onClick={openList}
                        disabled={saving}
                      >
                        Cancel
                      </ActionButton>
                      <ActionButton
                        variant="primary"
                        size="sm"
                        onClick={() => void submitForm()}
                        disabled={formDisabled || saving}
                      >
                        {saving
                          ? panelMode === "add"
                            ? "Creating…"
                            : "Saving…"
                          : panelMode === "add"
                            ? "Create floor"
                            : "Save changes"}
                      </ActionButton>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* ── Right: undo/redo, sync status, export, user ── */}
      <div className="flex items-center gap-1.5">
        <button type="button" className={iconButton} aria-label="Undo">
          <span
            className="material-symbols-outlined leading-none"
            style={{ fontSize: "20px" }}
          >
            undo
          </span>
        </button>
        <button type="button" className={iconButton} aria-label="Redo">
          <span
            className="material-symbols-outlined leading-none"
            style={{ fontSize: "20px" }}
          >
            redo
          </span>
        </button>

        <div className="mx-1 h-5 w-px bg-slate-200" />

        <div className="flex w-28 items-center gap-2 px-1 text-[0.7rem] font-semibold tracking-wider text-slate-400">
          {syncStatus === "error" ? (
            <>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
              <span className="truncate text-red-500">SAVE ERROR</span>
            </>
          ) : (
            <>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">AUTO-SAVE</span>
            </>
          )}
        </div>

        <ActionButton
          variant="primary"
          size="sm"
          className="h-8 px-3.5"
          leadingIcon={
            <span
              className="material-symbols-outlined leading-none"
              style={{ fontSize: "18px" }}
            >
              ios_share
            </span>
          }
        >
          Export
        </ActionButton>

        <div className="mx-1 h-5 w-px bg-slate-200" />

        {user ? (
          <span
            className="hidden max-w-32 truncate text-xs font-medium text-slate-500 sm:inline"
            title={user.email}
          >
            {user.fullName}
          </span>
        ) : null}
        <button
          type="button"
          className={iconButton}
          onClick={() => void logout()}
          title="Log out"
          aria-label="Log out"
        >
          <span
            className="material-symbols-outlined leading-none"
            style={{ fontSize: "20px" }}
          >
            logout
          </span>
        </button>
      </div>

      {/* ── Delete confirm dialog ── */}
      <ConfirmDialog
        open={!!pendingDeleteId}
        title="Delete floor?"
        message={`"${pendingFloor?.name ?? "This floor"}" and everything on it (nodes, edges, walls, rooms, and portal links) will be permanently deleted.`}
        confirmLabel="Delete"
        busyLabel="Deleting…"
        busy={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (deleting) return;
          setPendingDeleteId(null);
          setDeleteError("");
        }}
      />
    </header>
  );
};
