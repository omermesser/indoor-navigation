type NewMapCardProps = {
  onClick: () => void;
};

// Mirrors MapCard's banner + two-line title block so the "+" cell is exactly the
// same height as real cards in the grid.
export const NewMapCard = ({ onClick }: NewMapCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full flex-col overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-white/40 text-left outline-none transition hover:border-brand-400 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-500/40 motion-reduce:transition-none"
  >
    <div className="grid aspect-[16/9] w-full place-items-center">
      <span
        className="material-symbols-outlined leading-none text-slate-300 transition group-hover:text-brand-600 motion-reduce:transition-none"
        style={{ fontSize: "60px", fontVariationSettings: '"wght" 200' }}
      >
        add
      </span>
    </div>
    <div className="p-4">
      <span className="block text-lg font-semibold leading-tight text-slate-600 transition group-hover:text-brand-700 motion-reduce:transition-none">
        New map
      </span>
      <span className="mt-1.5 block text-xs leading-tight text-slate-400">
        Start a blank map
      </span>
    </div>
  </button>
);
