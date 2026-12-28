'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Laptop, Maximize2, Monitor, Minimize2, Smartphone, Tablet, Save } from 'lucide-react';

import { useToast } from '@/components/ui';
import type { Collaborator } from '@/types/collaborator.type';
import { apiFetch } from '@/utils/api-client';
import CustomersView from '@/features/client/customers/CustomersView';

const PRESETS = [
  { key: 'wide', width: 1440, icon: Monitor, title: 'Màn lớn (1440px)' },
  { key: 'desktop', width: 1280, icon: Laptop, title: 'Máy tính (1280px)' },
  { key: 'tablet', width: 768, icon: Tablet, title: 'Máy tính bảng (768px)' },
  { key: 'mobile', width: 390, icon: Smartphone, title: 'Điện thoại (390px)' },
] as const;

const MIN_WIDTH = 360;
const MAX_WIDTH = 1440;

interface Props {
  collaborators: Collaborator[];
  columnsPerRow: number;
  onColumnsChange: (value: number) => void;
}

interface CollaboratorSettingResponse {
  settingId: number;
  columnsPerRow: number;
  updatedAt: string;
  updatedBy: number | null;
}

export default function CollaboratorPreview({
  collaborators,
  columnsPerRow,
  onColumnsChange,
}: Props) {
  const toast = useToast();

  const [saving, setSaving] = useState(false);
  const [targetWidth, setTargetWidth] = useState(1280);
  const [fitMode, setFitMode] = useState(true);
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const updateWidth = () => {
      setContainerWidth(scrollEl.clientWidth);
    };

    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(scrollEl);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const contentEl = contentRef.current;
    if (!contentEl) return;

    let animationFrame = 0;

    const updateHeight = () => {
      cancelAnimationFrame(animationFrame);

      animationFrame = requestAnimationFrame(() => {
        const nextHeight = contentEl.scrollHeight;

        setContentHeight((previousHeight) =>
          previousHeight === nextHeight ? previousHeight : nextHeight
        );
      });
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(contentEl);

    const images = contentEl.querySelectorAll('img');

    images.forEach((img) => {
      img.addEventListener('load', updateHeight);
      img.addEventListener('error', updateHeight);
    });

    return () => {
      cancelAnimationFrame(animationFrame);
      observer.disconnect();

      images.forEach((img) => {
        img.removeEventListener('load', updateHeight);
        img.removeEventListener('error', updateHeight);
      });
    };
  }, [collaborators, columnsPerRow, targetWidth]);

  useEffect(() => {
    let active = true;

    const loadSetting = async () => {
      try {
        const result = await apiFetch<CollaboratorSettingResponse>(
          '/api/v1/collaborator-settings',
          { method: 'GET' }
        );

        if (active) {
          onColumnsChange(result.columnsPerRow);
        }
      } catch (error) {
        console.error('Load collaborator setting error:', error);

        if (active) {
          toast.error('Không thể lấy cấu hình.');
        }
      }
    };

    loadSetting();

    return () => {
      active = false;
    };
  }, [onColumnsChange, toast]);

  const handleSave = useCallback(async () => {
    try {
      setSaving(true);

      await apiFetch<CollaboratorSettingResponse>('/api/v1/collaborator-settings', {
        method: 'PUT',
        body: JSON.stringify({ columnsPerRow }),
      });

      toast.success('Đã lưu cấu hình thành công.');
    } catch (error) {
      console.error('Save collaborator setting error:', error);
      toast.error('Lưu cấu hình thất bại.');
    } finally {
      setSaving(false);
    }
  }, [columnsPerRow, toast]);

  const rawScale = containerWidth > 0 ? Math.min(1, containerWidth / targetWidth) : 1;

  const scale = fitMode ? rawScale : 1;

  const scaledWidth = Math.round(targetWidth * scale);

  const scaledHeight = contentHeight > 0 ? Math.ceil(contentHeight * scale) : undefined;

  const scalePercent = Math.round(scale * 100);

  return (
    <div className="collaborator-preview-device">
      <div className="collaborator-preview-toolbar">
        <div className="collaborator-preview-toolbar-top">
          <div className="collaborator-preview-toolbar-title">
            <div className="flex items-center gap-2 text-xs font-semibold text-text">
              <Eye size={14} className="text-primary" />

              <span>Xem trước trang khách hàng</span>

              <span className="rounded-md bg-surface-tertiary px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
                {targetWidth}px · {scalePercent}%
              </span>
            </div>
          </div>

          <div className="collaborator-preview-device-actions">
            <div className="inline-flex items-center rounded-xl border border-border bg-surface-secondary p-0.5">
              {PRESETS.map(({ key, width, icon: Icon, title }) => (
                <button
                  key={key}
                  type="button"
                  title={title}
                  aria-label={title}
                  aria-pressed={targetWidth === width}
                  onClick={() => setTargetWidth(width)}
                  className={`rounded-lg p-1.5 transition-colors ${
                    targetWidth === width
                      ? 'bg-primary-light text-primary-text'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <Icon size={14} />
                </button>
              ))}
            </div>

            <button
              type="button"
              title={fitMode ? 'Xem tỷ lệ thật (100%)' : 'Thu vừa khung'}
              aria-label={fitMode ? 'Xem tỷ lệ thật' : 'Thu vừa khung'}
              onClick={() => setFitMode((value) => !value)}
              className={`rounded-lg border p-1.5 transition-colors ${
                fitMode
                  ? 'border-primary bg-primary-light text-primary-text'
                  : 'border-border bg-surface-secondary text-text-muted hover:text-text'
              }`}
            >
              {fitMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>

        <div className="collaborator-preview-width-control">
          <span>{MIN_WIDTH}</span>

          <input
            type="range"
            min={MIN_WIDTH}
            max={MAX_WIDTH}
            step={10}
            value={targetWidth}
            onChange={(event) => setTargetWidth(Number(event.target.value))}
            aria-label="Chiều rộng khung xem trước"
          />

          <span>{MAX_WIDTH}</span>
        </div>

        <div className="collaborator-preview-settings">
          <div className="preview-columns">
            <label htmlFor="collaborator-columns-per-row">Số công ty / dòng</label>

            <select
              id="collaborator-columns-per-row"
              value={columnsPerRow}
              onChange={(event) => onColumnsChange(Number(event.target.value))}
            >
              <option value={2}>2 công ty</option>
              <option value={3}>3 công ty</option>
              <option value={4}>4 công ty</option>
              <option value={5}>5 công ty</option>
              <option value={6}>6 công ty</option>
            </select>
          </div>

          <button type="button" className="btn-save-setting" onClick={handleSave} disabled={saving}>
            <Save size={15} />

            {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="collaborator-preview-viewport">
        <div
          className="collaborator-preview-scaled-frame"
          style={{
            width: `${scaledWidth}px`,
            height: scaledHeight ? `${scaledHeight}px` : undefined,
          }}
        >
          <div
            ref={contentRef}
            className="collaborator-preview-scaled-content"
            style={{
              width: `${targetWidth}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              containerType: 'inline-size',
            }}
          >
            <CustomersView partners={collaborators} columnsPerRow={columnsPerRow} />
          </div>
        </div>
      </div>
    </div>
  );
}
