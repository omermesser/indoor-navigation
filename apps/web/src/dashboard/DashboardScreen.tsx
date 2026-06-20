import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { Building } from "@indoor/map-types";
import { api, getApiErrorCode } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ActionButton } from "../components/ui/ActionButton";

const fieldBase =
  "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2";
const fieldNormal = `${fieldBase} border-slate-200 focus:border-blue-500 focus:ring-blue-500/15`;
const fieldError = `${fieldBase} border-rose-400 focus:border-rose-500 focus:ring-rose-500/15`;

const fieldLabelClassName =
  "text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-slate-500";

const normalizeName = (value: string) => value.trim().toLowerCase();

export const DashboardScreen = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  // Id of the building currently being mutated (delete/rename), to disable its card.
  const [busyId, setBusyId] = useState<string | null>(null);

  const [isCreating, setIsCreating] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  // Server-reported field errors (cleared as the user edits).
  const [nameError, setNameError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [formError, setFormError] = useState("");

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
    return () => {
      cancelled = true;
    };
  }, []);

  const trimmedName = name.trim();
  // Live, client-side guard: the user already owns a map with this name. The
  // server enforces this too (NAME_ALREADY_EXISTS), but catching it here gives
  // instant feedback and disables submit before a round-trip.
  const duplicateName = useMemo(
    () =>
      trimmedName.length > 0 &&
      buildings.some((b) => normalizeName(b.name) === normalizeName(trimmedName)),
    [buildings, trimmedName],
  );
  const nameMessage =
    nameError || (duplicateName ? "You already have a map with this name." : "");

  const resetCreateForm = () => {
    setName("");
    setCode("");
    setAddress("");
    setNameError("");
    setCodeError("");
    setFormError("");
    setIsCreating(false);
  };

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!trimmedName || creating || duplicateName) return;
    setCreating(true);
    setNameError("");
    setCodeError("");
    setFormError("");
    try {
      const building = await api.createBuilding({
        name: trimmedName,
        code: code.trim() || undefined,
        address: address.trim() || undefined,
      });
      navigate(`/editor/${building.id}`);
    } catch (error) {
      const errorCode = getApiErrorCode(error);
      if (errorCode === "NAME_ALREADY_EXISTS") {
        setNameError("You already have a map with this name.");
      } else if (errorCode === "CODE_ALREADY_EXISTS") {
        setCodeError("This code is already used by another map.");
      } else {
        setFormError("Could not create the map. Please try again.");
      }
      setCreating(false);
    }
  };

  const renameBuilding = async (building: Building) => {
    const next = window.prompt("Rename map", building.name)?.trim();
    if (!next || next === building.name) return;
    // Block a clash with another of the user's maps before hitting the server.
    const clashes = buildings.some(
      (b) => b.id !== building.id && normalizeName(b.name) === normalizeName(next),
    );
    if (clashes) {
      window.alert("You already have a map with this name.");
      return;
    }
    setBusyId(building.id);
    try {
      const updated = await api.updateBuilding(building.id, { name: next });
      setBuildings((prev) =>
        prev.map((b) => (b.id === updated.id ? updated : b)),
      );
    } catch (error) {
      window.alert(
        getApiErrorCode(error) === "NAME_ALREADY_EXISTS"
          ? "You already have a map with this name."
          : "Could not rename the map. Please try again.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const deleteBuilding = async (building: Building) => {
    const confirmed = window.confirm(
      `Delete "${building.name}" and all of its floors and map data? This cannot be undone.`,
    );
    if (!confirmed) return;
    setBusyId(building.id);
    try {
      await api.deleteBuilding(building.id);
      setBuildings((prev) => prev.filter((b) => b.id !== building.id));
    } catch (error) {
      console.error("Failed to delete map:", error);
      window.alert("Could not delete the map. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-900">
      <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-3">
        <h1 className="text-lg font-bold tracking-tight text-blue-700">
          My maps
        </h1>
        <div className="flex items-center gap-3">
          {user ? (
            <span
              className="hidden max-w-40 truncate text-xs font-medium text-slate-500 sm:inline"
              title={user.email}
            >
              {user.fullName}
            </span>
          ) : null}
          <ActionButton
            variant="ghost"
            size="sm"
            onClick={() => {
              void logout();
            }}
          >
            Logout
          </ActionButton>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            Buildings you own. Open one to edit its floors and map.
          </p>
          {!isCreating ? (
            <ActionButton
              variant="primary"
              size="md"
              onClick={() => setIsCreating(true)}
            >
              + New map
            </ActionButton>
          ) : null}
        </div>

        {isCreating ? (
          <form
            onSubmit={submitCreate}
            className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="mb-3 text-sm font-semibold text-slate-900">
              New map
            </p>
            <div className="grid items-start gap-3 sm:grid-cols-3">
              <label className="grid gap-1 sm:col-span-1">
                <span className={fieldLabelClassName}>Name *</span>
                <input
                  autoFocus
                  className={nameMessage ? fieldError : fieldNormal}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setNameError("");
                    setFormError("");
                  }}
                  placeholder="e.g. Science Library"
                  aria-invalid={!!nameMessage}
                />
                {nameMessage ? (
                  <span className="text-xs text-rose-600">{nameMessage}</span>
                ) : null}
              </label>
              <label className="grid gap-1 sm:col-span-1">
                <span className={fieldLabelClassName}>Code</span>
                <input
                  className={codeError ? fieldError : fieldNormal}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setCodeError("");
                    setFormError("");
                  }}
                  placeholder="optional"
                  aria-invalid={!!codeError}
                />
                {codeError ? (
                  <span className="text-xs text-rose-600">{codeError}</span>
                ) : (
                  <span className="text-[0.68rem] text-slate-400">
                    Shareable code people enter on mobile to open this map.
                  </span>
                )}
              </label>
              <label className="grid gap-1 sm:col-span-1">
                <span className={fieldLabelClassName}>Address</span>
                <input
                  className={fieldNormal}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="optional"
                />
              </label>
            </div>

            {formError ? (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {formError}
              </p>
            ) : null}

            <div className="mt-4 flex justify-end gap-2">
              <ActionButton
                variant="ghost"
                size="sm"
                onClick={resetCreateForm}
                disabled={creating}
              >
                Cancel
              </ActionButton>
              <ActionButton
                type="submit"
                variant="primary"
                size="sm"
                disabled={!trimmedName || creating || duplicateName}
              >
                {creating ? "Creating…" : "Create map"}
              </ActionButton>
            </div>
          </form>
        ) : null}

        {status === "loading" ? (
          <p className="py-16 text-center text-sm text-slate-500">Loading…</p>
        ) : status === "error" ? (
          <p className="py-16 text-center text-sm text-rose-600">
            Couldn't load your maps. Please refresh.
          </p>
        ) : buildings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-700">No maps yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Create your first map to start editing floors.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {buildings.map((building) => {
              const busy = busyId === building.id;
              return (
                <li
                  key={building.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                  <div className="min-w-0">
                    <p
                      className="truncate text-base font-semibold text-slate-900"
                      title={building.name}
                    >
                      {building.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {[building.code, building.address]
                        .filter(Boolean)
                        .join(" · ") || "No details"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ActionButton
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      onClick={() => navigate(`/editor/${building.id}`)}
                      disabled={busy}
                    >
                      Open
                    </ActionButton>
                    <ActionButton
                      variant="secondary"
                      size="sm"
                      onClick={() => void renameBuilding(building)}
                      disabled={busy}
                    >
                      Rename
                    </ActionButton>
                    <ActionButton
                      variant="danger"
                      size="sm"
                      onClick={() => void deleteBuilding(building)}
                      disabled={busy}
                    >
                      Delete
                    </ActionButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
};
