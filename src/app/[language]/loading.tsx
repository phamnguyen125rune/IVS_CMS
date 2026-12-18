export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 py-12"
    >
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-border border-t-primary" />
      <p className="text-sm font-medium text-text-secondary">Đang tải dữ liệu...</p>
    </div>
  );
}
