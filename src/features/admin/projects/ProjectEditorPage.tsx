'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  ExternalLink,
  FileCode2,
  Images,
  Layers,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Star,
  Target,
  TrendingUp,
} from 'lucide-react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import { Button } from '@/components/ui';
import { useProjectEditor, type ProjectEditorTabKey } from './hooks/useProjectEditor';
import ProjectPreviewPane from './ProjectPreviewPane';
import ChallengeSolutionTab from './tabs/ChallengeSolutionTab';
import ContentTab from './tabs/ContentTab';
import GalleryTab from './tabs/GalleryTab';
import HeroMetaTab from './tabs/HeroMetaTab';
import LayoutTab from './tabs/LayoutTab';
import ResultsTab from './tabs/ResultsTab';
import SeoTab from './tabs/SeoTab';
import TestimonialSidebarTab from './tabs/TestimonialSidebarTab';

interface ProjectEditorPageProps {
  projectId: number;
}

export default function ProjectEditorPage({ projectId }: ProjectEditorPageProps) {
  const editor = useProjectEditor(projectId);
  const [showPreview, setShowPreview] = useState(true);

  const { draft, activeTab, canUpdate, isDirty, dirtyTabs, saving, editorPending } = editor;

  const tabs: Array<{ key: ProjectEditorTabKey; label: string; icon: typeof Layers; badge?: number }> = [
    { key: 'layout', label: 'Bố cục', icon: Layers },
    { key: 'hero', label: 'Hero & Meta', icon: Sparkles },
    { key: 'results', label: 'Kết quả', icon: TrendingUp, badge: draft?.content.results.length },
    { key: 'content', label: 'Tổng quan & HTML', icon: FileCode2 },
    { key: 'challengeSolution', label: 'Thách thức & Giải pháp', icon: Target },
    { key: 'gallery', label: 'Gallery', icon: Images, badge: draft?.content.gallery.length },
    { key: 'testimonial', label: 'Đánh giá & Sidebar', icon: Award },
    { key: 'seo', label: 'SEO', icon: Search },
  ];

  if (editor.loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-text-muted">
        <Loader2 size={18} className="animate-spin" /> Đang tải...
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="p-6">
        <p className="mb-4 text-sm text-error">Không tìm thấy dự án.</p>
        <Link to="/admin/du-an" className="text-sm font-medium text-primary hover:underline">
          ← Quay lại danh sách dự án
        </Link>
      </div>
    );
  }

  const readOnly = !canUpdate;

  return (
    <div className="space-y-4 p-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/admin/du-an"
            className="rounded-xl border border-border p-2 text-text-secondary hover:bg-hover"
            title="Quay lại danh sách"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-lg font-bold text-text">{draft.title}</h1>
              {isDirty && (
                <span className="rounded-full bg-warning-light px-2 py-0.5 text-[11px] font-semibold text-warning">
                  Chưa lưu
                </span>
              )}
              {readOnly && (
                <span className="rounded-full bg-surface-tertiary px-2 py-0.5 text-[11px] font-medium text-text-muted">
                  Chỉ xem
                </span>
              )}
            </div>
            <p className="truncate text-xs text-text-muted">
              /vi/du-an/{draft.slug || draft.projectId}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPreview((v) => !v)}>
            {showPreview ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
            {showPreview ? 'Ẩn Preview' : 'Hiện Preview'}
          </Button>

          <Link
            to={`/du-an/${draft.slug || draft.projectId}`}
            target="_blank"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              draft.isActive
                ? 'border-border text-text-secondary hover:bg-hover'
                : 'border-warning/40 bg-warning-light text-warning'
            }`}
            title={draft.isActive ? 'Xem trang công khai' : 'Dự án đang ẩn'}
          >
            <ExternalLink size={14} /> {draft.isActive ? 'Xem trang thật' : 'Đang ẩn'}
          </Link>

          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => editor.patchDraft({ isActive: !draft.isActive })}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  draft.isActive
                    ? 'border-success/40 bg-success-light text-success'
                    : 'border-border bg-surface-secondary text-text-muted hover:bg-hover'
                }`}
                title="Nhấn Lưu thay đổi để áp dụng"
              >
                {draft.isActive ? 'Đang hiển thị' : 'Đang ẩn'}
              </button>
              <button
                type="button"
                onClick={() => editor.patchDraft({ isFeatured: !draft.isFeatured })}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  draft.isFeatured
                    ? 'border-amber-400/50 bg-amber-500/10 text-amber-600'
                    : 'border-border bg-surface-secondary text-text-muted hover:bg-hover'
                }`}
                title="Nhấn Lưu thay đổi để áp dụng"
              >
                <Star size={14} fill={draft.isFeatured ? 'currentColor' : 'none'} />
                Nổi bật
              </button>
              <Button
                variant="outline"
                size="sm"
                disabled={!isDirty || saving}
                onClick={editor.resetDraft}
              >
                <RotateCcw size={14} /> Khôi phục
              </Button>
              <Button
                size="sm"
                disabled={saving || editorPending || !isDirty}
                onClick={() => void editor.handleSave()}
                title="Lưu thay đổi (Ctrl + S)"
              >
                {saving || editorPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                {editorPending ? 'Đang tải ảnh...' : 'Lưu thay đổi'}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Main 2-column Builder */}
      <div className={`grid grid-cols-1 gap-5 ${showPreview ? 'xl:grid-cols-12' : ''}`}>
        <div className={`min-w-0 space-y-4 ${showPreview ? 'xl:col-span-6' : ''}`}>
          {/* Tab Bar */}
          <div className="flex flex-nowrap gap-1 overflow-x-auto rounded-2xl border border-border bg-surface p-2 [scrollbar-width:thin]">
            {tabs.map(({ key, label, icon: Icon, badge }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => editor.setActiveTab(key)}
                  className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-text-secondary hover:bg-hover hover:text-text'
                  }`}
                >
                  <Icon size={14} />
                  <span>{label}</span>
                  {typeof badge === 'number' && badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-white/20 text-white' : 'bg-surface-tertiary text-text-muted'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                  {dirtyTabs[key] && (
                    <span
                      className={`h-2 w-2 rounded-full ${active ? 'bg-amber-300' : 'bg-amber-500'}`}
                      title="Chưa lưu"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Tab Panel */}
          {activeTab === 'layout' && (
            <LayoutTab draft={draft} disabled={readOnly} onPatchSettings={editor.patchSettings} />
          )}
          {activeTab === 'hero' && (
            <HeroMetaTab
              draft={draft}
              categories={editor.categories}
              disabled={readOnly}
              onPatchDraft={editor.patchDraft}
              onPatchSettings={editor.patchSettings}
              onChangeMetaItems={(metaItems) => editor.patchContent({ metaItems })}
            />
          )}
          {activeTab === 'results' && (
            <ResultsTab
              settings={draft.content.settings}
              items={draft.content.results}
              disabled={readOnly}
              onPatchSettings={editor.patchSettings}
              onChange={(results) => editor.patchContent({ results })}
            />
          )}
          {activeTab === 'content' && (
            <ContentTab
              settings={draft.content.settings}
              overviewParagraphs={draft.content.overviewParagraphs}
              richContentHtml={draft.content.richContentHtml}
              disabled={readOnly}
              onPatchSettings={editor.patchSettings}
              onChangeOverview={(overviewParagraphs) => editor.patchContent({ overviewParagraphs })}
              onChangeRichHtml={(richContentHtml) => editor.patchContent({ richContentHtml })}
              onPendingChange={editor.setEditorPending}
            />
          )}
          {activeTab === 'challengeSolution' && (
            <ChallengeSolutionTab
              challengesTitle={draft.content.challengesTitle}
              challenges={draft.content.challenges}
              solutionsTitle={draft.content.solutionsTitle}
              solutions={draft.content.solutions}
              disabled={readOnly}
              onChangeChallengesTitle={(challengesTitle) => editor.patchContent({ challengesTitle })}
              onChangeChallenges={(challenges) => editor.patchContent({ challenges })}
              onChangeSolutionsTitle={(solutionsTitle) => editor.patchContent({ solutionsTitle })}
              onChangeSolutions={(solutions) => editor.patchContent({ solutions })}
            />
          )}
          {activeTab === 'gallery' && (
            <GalleryTab
              settings={draft.content.settings}
              items={draft.content.gallery}
              disabled={readOnly}
              onPatchSettings={editor.patchSettings}
              onChange={(gallery) => editor.patchContent({ gallery })}
            />
          )}
          {activeTab === 'testimonial' && (
            <TestimonialSidebarTab
              settings={draft.content.settings}
              testimonial={draft.content.testimonial}
              technologies={draft.content.technologies}
              disabled={readOnly}
              onPatchSettings={editor.patchSettings}
              onChangeTestimonial={(testimonial) => editor.patchContent({ testimonial })}
              onChangeTechnologies={(technologies) => editor.patchContent({ technologies })}
            />
          )}
          {activeTab === 'seo' && (
            <SeoTab draft={draft} disabled={readOnly} onPatchSettings={editor.patchSettings} />
          )}
        </div>

        {showPreview && (
          <div className="min-w-0 xl:col-span-6">
            <ProjectPreviewPane data={draft} />
          </div>
        )}
      </div>
    </div>
  );
}
