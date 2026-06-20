import { useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useEditorContext } from "../context/EditorContext";
import { ActionButton } from "../../components/ui/ActionButton";
import { useAuth } from "../../auth/AuthContext";

const fieldClassName =
  "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

const fieldLabelClassName =
  "text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-slate-500";

export const EditorTopBar = () => {
  const { building, map, floors, loadFloor, createFloor, deleteFloor, syncStatus, isLoading } =
    useEditorContext();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  const [level, setLevel] = useState("");
  const [metersPerPixel, setMetersPerPixel] = useState("");

  const currentFloor = floors.find((floor) => floor.id === map.floorId);
  const canDelete = floors.length > 1;

  const openAddForm = () => {
    const nextLevel = floors.reduce((max, f) => Math.max(max, f.level), 0) + 1;
    setName(`Floor ${nextLevel}`);
    setLevel(String(nextLevel));
    setMetersPerPixel(String(map.metersPerPixel));
    setIsAdding(true);
  };

  const submitAddForm = async () => {
    const trimmedName = name.trim();
    const parsedLevel = Number(level);
    const parsedMpp = Number(metersPerPixel);
    if (
      !trimmedName ||
      !Number.isFinite(parsedLevel) ||
      !Number.isFinite(parsedMpp) ||
      parsedMpp <= 0
    ) {
      return;
    }
    await createFloor({
      name: trimmedName,
      level: parsedLevel,
      metersPerPixel: parsedMpp,
    });
    setIsAdding(false);
  };

  const handleDelete = () => {
    if (!canDelete) return;
    const confirmed = window.confirm(
      `Delete "${currentFloor?.name ?? "this floor"}" and everything on it (nodes, edges, walls, rooms, and portal links)? This cannot be undone.`,
    );
    if (confirmed) {
      deleteFloor(map.floorId);
    }
  };

  return (
    <header className="relative flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700">
      <div className="flex min-w-0 items-center gap-4">
        <img
          src="/official-icon.png"
          alt="Indoor Navigation"
          className="h-7 w-auto object-contain"
        />
<<<<<<< HEAD
        <div className="text-lg font-bold tracking-tight text-blue-700">
          {map.name}
=======
        <ActionButton
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 px-2 text-slate-600"
          onClick={() => navigate("/")}
          aria-label="Back to my maps"
        >
          ← My maps
        </ActionButton>
        <div className="max-w-44 truncate text-lg font-bold tracking-tight text-blue-700" title={building.name}>
          {building.name}
>>>>>>> 7f1b88024d23c0c1d832ecc7cfc3af957bc5c02c
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-slate-300">/</span>
          <select
            className="max-w-44 truncate rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:cursor-not-allowed disabled:opacity-50"
            value={map.floorId}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              loadFloor(event.target.value)
            }
            disabled={isLoading}
            aria-label="Active floor"
          >
            {floors.length === 0 ? (
              <option value={map.floorId}>
                {isLoading ? "Loading…" : map.name}
              </option>
            ) : (
              floors.map((floor) => (
                <option key={floor.id} value={floor.id}>
                  {floor.name} (L{floor.level})
                </option>
              ))
            )}
          </select>
          <ActionButton
            variant="ghost"
            size="sm"
            className="h-8 px-2"
            onClick={openAddForm}
            disabled={isLoading}
            aria-label="Add floor"
          >
            + Floor
          </ActionButton>
          <ActionButton
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-red-600 disabled:opacity-40"
            onClick={handleDelete}
            disabled={!canDelete || isLoading}
            aria-label="Delete floor"
          >
            Delete
          </ActionButton>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ActionButton
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-0"
          aria-label="Undo"
        >
          ↶
        </ActionButton>
        <ActionButton
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-0"
          aria-label="Redo"
        >
          ↷
        </ActionButton>
        <div className="mx-1 h-4 w-px bg-slate-200" />
        <div className="flex w-28 items-center gap-2 px-2 text-[0.7rem] font-semibold tracking-wider text-slate-400">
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
        <ActionButton variant="primary" size="sm" className="h-8 px-4">
          Export
        </ActionButton>
        <div className="mx-1 h-4 w-px bg-slate-200" />
        {user ? (
          <span
            className="hidden max-w-32 truncate text-xs font-medium text-slate-500 sm:inline"
            title={user.email}
          >
            {user.fullName}
          </span>
        ) : null}
        <ActionButton
          variant="ghost"
          size="sm"
          className="h-8"
          onClick={() => {
            void logout();
          }}
          aria-label="Log out"
        >
          Logout
        </ActionButton>
      </div>

      {isAdding ? (
        <div className="absolute left-4 top-full z-20 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl ring-1 ring-slate-950/5">
          <p className="mb-2 text-sm font-semibold text-slate-900">New floor</p>
          <div className="grid gap-2.5">
            <label className="grid gap-1">
              <span className={fieldLabelClassName}>Name</span>
              <input
                className={fieldClassName}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Floor 4"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1">
                <span className={fieldLabelClassName}>Level</span>
                <input
                  className={fieldClassName}
                  type="number"
                  step="1"
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                />
              </label>
              <label className="grid gap-1">
                <span className={fieldLabelClassName}>Meters / px</span>
                <input
                  className={fieldClassName}
                  type="number"
                  step="0.001"
                  min="0"
                  value={metersPerPixel}
                  onChange={(event) => setMetersPerPixel(event.target.value)}
                />
              </label>
            </div>
            <div className="mt-1 flex justify-end gap-2">
              <ActionButton
                variant="ghost"
                size="sm"
                onClick={() => setIsAdding(false)}
              >
                Cancel
              </ActionButton>
              <ActionButton
                variant="primary"
                size="sm"
                onClick={submitAddForm}
                disabled={isLoading}
              >
                Create floor
              </ActionButton>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
};
