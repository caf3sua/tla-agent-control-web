export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hours > 0) {
    return `${hours}g ${mins}p`;
  }
  return `${mins} phút`;
}

export function formatMinutes(minutes: number): string {
  const safe = Math.max(0, Math.floor(minutes || 0));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours > 0 && mins > 0) return `${hours}g ${mins}p`;
  if (hours > 0) return `${hours} giờ`;
  return `${mins} phút`;
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return 'Chưa từng kết nối';
  const dt = new Date(iso);
  const diffSec = Math.floor((Date.now() - dt.getTime()) / 1000);
  if (diffSec < 15) return 'Vừa xong';
  if (diffSec < 60) return `${diffSec} giây trước`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  return dt.toLocaleString('vi-VN');
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function getSoftwareEventBadge(eventType: string): { label: string; className: string } {
  switch (eventType) {
    case 'installed':
      return { label: 'Đã cài mới', className: 'bg-blue-100 text-blue-800 border-blue-200' };
    case 'uninstalled':
      return { label: 'Đã gỡ bỏ', className: 'bg-slate-100 text-slate-700 border-slate-200' };
    case 'install_blocked':
      return { label: 'Chặn cài đặt', className: 'bg-red-100 text-red-800 border-red-200' };
    case 'install_approved':
      return { label: 'Phụ huynh cho cài', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'offline_unlock_success':
      return { label: 'Mở khóa bằng PIN', className: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'offline_unlock_failed':
      return { label: 'Nhập sai PIN mở khóa', className: 'bg-rose-100 text-rose-800 border-rose-200' };
    case 'uninstall_attempt_blocked':
      return { label: 'Chặn gỡ Agent', className: 'bg-purple-100 text-purple-800 border-purple-200' };
    default:
      return { label: eventType, className: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}
