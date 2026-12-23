'use client';

import { useCallback, useEffect, useState } from 'react';
import { Laptop, Loader2, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { useToast } from '@/components/ui';
import { securityService } from '@/services/security.service';
import type { ActiveSession } from '@/types/security.type';

function formatRelativeTime(value: string | null): string {
  if (!value) return 'Không rõ';
  const date = new Date(value);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (!Number.isFinite(diffSeconds) || diffSeconds < 0) return date.toLocaleString('vi-VN');
  if (diffSeconds < 60) return 'Vừa xong';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} phút trước`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} giờ trước`;
  return date.toLocaleString('vi-VN');
}

export default function ProfileSessionsSection() {
  const toast = useToast();
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<number | 'others' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await securityService.getSessions();
      setSessions(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không tải được danh sách phiên');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleRevoke = async (sessionId: number) => {
    setWorkingId(sessionId);
    try {
      await securityService.revokeSession(sessionId);
      toast.success('Đã đăng xuất thiết bị');
      await loadSessions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đăng xuất thiết bị');
    } finally {
      setWorkingId(null);
    }
  };

  const handleRevokeOthers = async () => {
    setWorkingId('others');
    try {
      const res = await securityService.revokeOtherSessions();
      toast.success(`Đã đăng xuất ${res.revokedCount} thiết bị khác`);
      await loadSessions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đăng xuất thiết bị khác');
    } finally {
      setWorkingId(null);
    }
  };

  const otherCount = sessions.filter((s) => !s.current).length;

  return (
    <section className="rounded-lg border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary-text">
            <Laptop size={18} />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-text">
              Phiên đăng nhập đang hoạt động
            </h2>
            <p className="text-xs text-text-secondary">
              Danh sách các thiết bị đang giữ phiên làm việc cho tài khoản này.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadSessions()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-secondary"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Làm mới
          </button>
          {otherCount > 0 && (
            <button
              type="button"
              onClick={() => void handleRevokeOthers()}
              disabled={workingId !== null}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {workingId === 'others' ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <ShieldAlert size={13} />
              )}
              Đăng xuất thiết bị khác ({otherCount})
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-text-secondary">
          <Loader2 size={15} className="animate-spin" />
          Đang tải danh sách thiết bị...
        </div>
      ) : sessions.length === 0 ? (
        <p className="mt-4 text-xs text-text-secondary">
          Không tìm thấy phiên đăng nhập nào đang hoạt động.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-border rounded-lg border border-border">
          {sessions.map((session) => (
            <div
              key={session.sessionId}
              className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-text">{session.deviceName}</span>
                  {session.current && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                      Thiết bị hiện tại
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-text-secondary">
                  <span>IP: {session.ipAddress || 'Không rõ'}</span>
                  {session.deviceId && <span>Mã thiết bị: {session.deviceId.slice(0, 12)}</span>}
                  {session.lastUsedAt && (
                    <span title={new Date(session.lastUsedAt).toLocaleString('vi-VN')}>
                      Hoạt động: {formatRelativeTime(session.lastUsedAt)}
                    </span>
                  )}
                </div>
              </div>

              {!session.current && (
                <button
                  type="button"
                  onClick={() => void handleRevoke(session.sessionId)}
                  disabled={workingId !== null}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                >
                  {workingId === session.sessionId ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <LogOut size={13} />
                  )}
                  Đăng xuất
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
