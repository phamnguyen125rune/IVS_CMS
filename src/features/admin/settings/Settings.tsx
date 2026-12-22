'use client';

import { Loader2, Save } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

import { SETTINGS_TABS, type SettingsTabKey } from './constants/settings.constants';

import GeneralSettings from './GeneralSettings';
import AppearanceSettings from './AppearanceSettings';
import SettingsTabs from './SettingsTabs';
import SystemLogs from './SystemLogs';

import { useGeneralInfo } from './hooks/useGeneralInfo';

const VALID_TABS = new Set<string>(SETTINGS_TABS.map((t) => t.key));

export default function Settings() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get('tab');
  const activeTab: SettingsTabKey =
    tabParam && VALID_TABS.has(tabParam) ? (tabParam as SettingsTabKey) : 'general';

  const handleTabChange = useCallback(
    (tab: SettingsTabKey) => {
      router.replace(`${pathname}?tab=${tab}`);
    },
    [router, pathname]
  );

  const { info, loading, saving, handleChange, handleSave } = useGeneralInfo();

  /**
   * Save dữ liệu General tab.
   */
  const handleGeneralSave = () => {
    handleSave(info);
  };

  return (
    <div
      className="
        relative min-h-full
        p-6
      "
      style={{
        background: 'var(--background)',
        color: 'var(--text)',
      }}
    >
      {/* =====================================================
          HEADER
      ====================================================== */}
      <div
        className="
          mb-6 flex
          flex-col gap-4
          sm:flex-row
          sm:items-center
          sm:justify-between
        "
      >
        <div>
          <h1
            className="
              font-display
              text-xl font-bold
            "
            style={{
              color: 'var(--text)',
            }}
          >
            Quản lý Cài đặt
          </h1>

          <p
            className="mt-0.5 text-sm"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Cấu hình hệ thống và tùy chỉnh nền tảng
          </p>
        </div>

        {(activeTab === 'general' || activeTab === 'appearance') && (
          <button
            type="button"
            onClick={handleGeneralSave}
            disabled={loading || saving}
            className="
              flex shrink-0
              items-center justify-center
              gap-2 rounded-xl
              px-5 py-2.5
              text-sm font-semibold
              transition-opacity
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
            style={{
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
            }}
          >
            {loading || saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}

            {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
          </button>
        )}
      </div>

      {/* =====================================================
          MAIN
      ====================================================== */}
      <div
        className="
          flex flex-col
          gap-5 pb-20
          md:flex-row
        "
      >
        {/* Content */}
        <main
          className="
            min-w-0
            max-w-5xl flex-1
          "
        >
          {/* =================================================
              GENERAL
          ================================================== */}
          {activeTab === 'general' && <GeneralSettings info={info} onChange={handleChange} />}

          {/* =================================================
              APPEARANCE
          ================================================== */}
          {activeTab === 'appearance' && <AppearanceSettings info={info} onChange={handleChange} />}

          {/* =================================================
              NOTIFICATION
          ================================================== */}
          {activeTab === 'notification' && (
            <EmptyTab
              title="Cài đặt thông báo"
              description="Tính năng cấu hình thông báo đang được phát triển và sẽ sớm được bổ sung."
            />
          )}

          {/* =================================================
              SECURITY
          ================================================== */}
          {activeTab === 'security' && (
            <EmptyTab
              title="Cài đặt bảo mật"
              description="Tính năng cấu hình bảo mật động (chính sách mật khẩu, xác thực 2 lớp theo vai trò, Cloudflare Turnstile) đang được triển khai."
            />
          )}

          {/* =================================================
              LOGS
          ================================================== */}
          {activeTab === 'logs' && <SystemLogs />}
        </main>
      </div>
    </div>
  );
}

/* =========================================================
   EMPTY TAB
========================================================= */

function EmptyTab({ title, description }: { title: string; description: string }) {
  return (
    <div
      className="
        rounded-2xl border p-6
      "
      style={{
        background: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <h2
        className="
          mb-2 font-display
          font-semibold
        "
        style={{
          color: 'var(--text)',
        }}
      >
        {title}
      </h2>

      <p
        className="text-sm"
        style={{
          color: 'var(--text-secondary)',
        }}
      >
        {description}
      </p>
    </div>
  );
}
