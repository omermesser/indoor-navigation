export const EditorLoading = () => (
  <main className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-4 bg-white text-slate-500">
    <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-slate-200 border-t-brand-600" />
    <p className="text-sm font-medium">Loading map…</p>
  </main>
);
