import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  label: string;
}

export function OfflineIndicator({ label }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--foreground)] shadow-md md:bottom-4"
    >
      <WifiOff className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
