import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import type { Building, BuildingPreview } from "@indoor/map-types";
import { MapPreview, MapPreviewFallback } from "./MapPreview";

export type MapCardDraft = { name: string; code: string; address: string };

type MapCardProps = {
  mode: "view" | "edit";
  /** Present for a view card or when editing an existing map; absent for a new draft. */
  building?: Building;
  /** True while editing a not-yet-saved draft (no delete; cancel discards). */
  isCreate?: boolean;
  /** Graph geometry for the banner; undefined while loading or if none exists. */
  preview?: BuildingPreview;
  draft: MapCardDraft;
  nameMessage?: string;
  codeError?: string;
  formError?: string;
  canSave: boolean;
  saving: boolean;
  onOpen?: () => void;
  onStartEdit?: () => void;
  onChangeDraft: (patch: Partial<MapCardDraft>) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete?: () => void;
};

const cardShell =
  "relative overflow-hidden rounded-2xl border bg-white shadow-sm";

const iconButton =
  "inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/80 outline-none backdrop-blur-sm transition focus-visible:ring-2 focus-visible:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none";

// View text and edit input render as <input> in BOTH modes so the box metrics
// are identical — edit just unlocks them. This is what stops the title line from
// jumping when toggling modes.
const nameBase =
  "w-full appearance-none truncate border-x-0 border-t-0 border-b bg-transparent p-0 text-lg font-semibold leading-tight text-brand-800 outline-none";
const detailBase =
  "appearance-none border-x-0 border-t-0 border-b bg-transparent p-0 text-xs leading-tight outline-none";

const formatDetails = (building?: Building) =>
  [building?.code, building?.address].filter(Boolean).join(" · ") ||
  "No details";

export const MapCard = (props: MapCardProps) => {
  const {
    mode,
    building,
    isCreate,
    preview,
    draft,
    nameMessage,
    codeError,
    formError,
    canSave,
    saving,
    onOpen,
    onStartEdit,
    onChangeDraft,
    onSave,
    onCancel,
    onDelete,
  } = props;

  const nameRef = useRef<HTMLInputElement>(null);

  // Focus the name field whenever the card enters edit mode, so editing in place
  // feels like the title text simply became typeable.
  useEffect(() => {
    if (mode === "edit") nameRef.current?.focus();
  }, [mode]);

  const hasPreview =
    !!preview &&
    (preview.nodes.length > 0 ||
      preview.walls.length > 0 ||
      preview.rooms.length > 0);
  // The banner is identical in both modes, so it can never contribute to a shift.
  const banner = (
    <div className="pointer-events-none relative aspect-[16/9] w-full bg-gradient-to-br from-brand-50 to-slate-50">
      {hasPreview ? (
        <MapPreview
          nodes={preview!.nodes}
          edges={preview!.edges}
          walls={preview!.walls}
          rooms={preview!.rooms}
        />
      ) : (
        <div className="grid h-full w-full place-items-center">
          <MapPreviewFallback />
        </div>
      )}
    </div>
  );

  if (mode === "view") {
    const name = building?.name ?? "";
    return (
      <div
        className={`group ${cardShell} border-slate-200 transition hover:shadow-md focus-within:shadow-md`}
      >
        {/* Full-cover target: clicking (or Enter/Space on) the card opens the map. */}
        <button
          type="button"
          aria-label={`Open ${name}`}
          onClick={onOpen}
          className="absolute inset-0 z-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
        />
        {banner}
        <div className="absolute right-2 top-2 z-10">
          <button
            type="button"
            aria-label={`Edit ${name}`}
            onClick={onStartEdit}
            className={`text-slate-500 opacity-0 hover:text-brand-700 focus-visible:opacity-100 group-hover:opacity-100 ${iconButton}`}
          >
            <span className="material-symbols-outlined text-[18px] leading-none">
              edit
            </span>
          </button>
        </div>
        {/* Title block — clicks fall through to the open target beneath it. */}
        <div className="pointer-events-none relative z-0 min-w-0 p-4">
          <input
            className={`${nameBase} border-transparent`}
            value={name}
            title={name}
            readOnly
            tabIndex={-1}
            aria-hidden="true"
          />
          <input
            className={`mt-1.5 w-full truncate ${detailBase} border-transparent text-slate-500`}
            value={formatDetails(building)}
            readOnly
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>
      </div>
    );
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (canSave) onSave();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  };

  const error = nameMessage || codeError || formError;

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      className={`${cardShell} border-brand-300 ring-2 ring-brand-500/15`}
    >
      {banner}
      {/* Trash sits alone on the far left, opposite the save/discard controls. */}
      {!isCreate ? (
        <div className="absolute left-2 top-2 z-10">
          <button
            type="button"
            aria-label={`Delete ${draft.name || "map"}`}
            onClick={onDelete}
            disabled={saving}
            className={`text-slate-500 hover:text-red-700 ${iconButton}`}
          >
            <span className="material-symbols-outlined text-[18px] leading-none">
              delete
            </span>
          </button>
        </div>
      ) : null}
      {/* Right cluster, left → right: discard, checkmark (rightmost). */}
      <div className="absolute right-2 top-2 z-10 flex items-center gap-0.5">
        <button
          type="button"
          aria-label="Discard changes"
          onClick={onCancel}
          disabled={saving}
          className={`text-slate-500 hover:text-slate-700 ${iconButton}`}
        >
          <span className="material-symbols-outlined text-[18px] leading-none">
            close
          </span>
        </button>
        <button
          type="submit"
          aria-label={isCreate ? "Create map" : "Save changes"}
          disabled={!canSave}
          className={`text-brand-700 hover:text-brand-800 ${iconButton}`}
        >
          <span className="material-symbols-outlined text-[18px] leading-none">
            check
          </span>
        </button>
      </div>

      <div className="relative z-0 min-w-0 p-4">
        <input
          ref={nameRef}
          className={`${nameBase} border-slate-200 transition placeholder:font-medium placeholder:text-slate-300 focus:border-brand-500`}
          value={draft.name}
          onChange={(e) => onChangeDraft({ name: e.target.value })}
          placeholder="Map name"
          aria-label="Map name"
          aria-invalid={!!nameMessage}
          disabled={saving}
        />
        <div className="mt-1.5 flex items-center gap-1.5">
          <input
            className={`w-20 text-slate-600 transition placeholder:text-slate-400 focus:border-brand-500 ${detailBase} border-slate-200`}
            value={draft.code}
            onChange={(e) => onChangeDraft({ code: e.target.value })}
            placeholder="Code"
            aria-label="Shareable code"
            aria-invalid={!!codeError}
            disabled={saving}
          />
          <span className="text-xs leading-tight text-slate-300">·</span>
          <input
            className={`min-w-0 flex-1 text-slate-600 transition placeholder:text-slate-400 focus:border-brand-500 ${detailBase} border-slate-200`}
            value={draft.address}
            onChange={(e) => onChangeDraft({ address: e.target.value })}
            placeholder="Address"
            aria-label="Address"
            disabled={saving}
          />
        </div>
      </div>

      {/* Errors overlay the card bottom so the view↔edit transition never reflows. */}
      {error ? (
        <p className="absolute inset-x-4 bottom-2 truncate bg-white/95 text-xs text-rose-600">
          {error}
        </p>
      ) : null}
    </form>
  );
};
