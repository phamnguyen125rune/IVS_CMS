import SystemLogs from '@/features/admin/settings/SystemLogs';

export default function LogsPage() {
  return (
    <div
      className="relative min-h-full p-6"
      style={{
        background: 'var(--background)',
        color: 'var(--text)',
      }}
    >
      <SystemLogs />
    </div>
  );
}
