'use client';

import { useCallback, useEffect, useState, useSyncExternalStore, useRef } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import {
  ClassicEditor,
  FileRepository,
  PendingActions,
  ButtonView,
  type FileLoader,
  type Editor,
  type UploadAdapter,
} from 'ckeditor5';
import {
  CKEDITOR_HEADING_CONFIG,
  CKEDITOR_IMAGE_CONFIG,
  CKEDITOR_PLUGINS,
  CKEDITOR_TOOLBAR_ITEMS,
} from './richTextEditor.config';

import 'ckeditor5/ckeditor5.css';
import { mediaService } from '@/services/media.service';
import type { Media } from '@/types/media.type';
import PostMediaLibraryModal from './PostMediaLibraryModal';

interface MediaResponse {
  result?: Media[];
  data?: Media[];
  meta?: {
    page?: number;
    size?: number;
    total?: number;
    pages?: number;
  };
}

class MediaUploadAdapter implements UploadAdapter {
  private controller = new AbortController();

  constructor(
    private loader: FileLoader,
    private onRegisterPendingFile?: (blobUrl: string, file: File) => void
  ) { }

  async upload() {
    const file = await this.loader.file;

    if (this.controller.signal.aborted) {
      throw new Error('Đã hủy tải ảnh.');
    }

    if (!file || !['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      throw new Error('Vui lòng chọn ảnh JPEG, PNG, GIF hoặc WebP.');
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Ảnh không được vượt quá 10 MB.');
    }

    if (this.onRegisterPendingFile) {
      const blobUrl = URL.createObjectURL(file);
      this.onRegisterPendingFile(blobUrl, file);

      return { default: blobUrl };
    }

    const media = await mediaService.uploadMedia(file, this.controller.signal);

    return {
      default: `/api/v1/media/${media.mediaId}/view`,
    };
  }

  abort() {
    this.controller.abort();
  }
}

function mediaLibraryPlugin(editor: Editor) {
  editor.ui.componentFactory.add('insertFromMedia', (locale) => {
    const view = new ButtonView(locale);

    view.set({
      label: 'Chọn từ Thư viện Media',
      tooltip: true,
      icon: '<svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path d="M2.5 4.5A1.5 1.5 0 0 1 4 3h4.2l1.5 1.5H16A1.5 1.5 0 0 1 17.5 6v9.5A1.5 1.5 0 0 1 16 17H4a1.5 1.5 0 0 1-1.5-1.5v-11Zm1.5 0v11h12V6H9.08l-1.5-1.5H4Z"/></svg>',
    });

    view.on('execute', () => {
      window.dispatchEvent(new CustomEvent('ckeditor:open-media-library'));
    });

    return view;
  });
}

function mediaUploadPlugin(editor: Editor) {
  editor.plugins.get(FileRepository).createUploadAdapter = (loader) =>
    new MediaUploadAdapter(loader, (blobUrl, file) => {
      window.dispatchEvent(
        new CustomEvent('ckeditor:register-pending-file', {
          detail: { blobUrl, file },
        })
      );
    });
}

function videoUploadPlugin(editor: Editor) {
  editor.ui.componentFactory.add('uploadVideo', (locale) => {
    const view = new ButtonView(locale);

    view.set({
      label: 'Tải video lên',
      tooltip: true,
      icon: '<svg viewBox="0 0 20 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M2.5 4.5A1.5 1.5 0 0 1 4 3h9a1.5 1.5 0 0 1 1.5 1.5v3.3l3.15-2.1A.75.75 0 0 1 18.75 6.3v7.4a.75.75 0 0 1-1.1.66L14.5 12.2v3.3A1.5 1.5 0 0 1 13 17H4a1.5 1.5 0 0 1-1.5-1.5v-11Zm1.5 0v11h9v-11H4Zm10.5 5.1 2.75 1.83V8.57L14.5 10.4Z"/></svg>',
    });

    view.on('execute', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/*';

      input.onchange = () => {
        const file = input.files?.[0];

        if (!file) return;

        const blobUrl = URL.createObjectURL(file);

        window.dispatchEvent(
          new CustomEvent('ckeditor:register-pending-file', {
            detail: { blobUrl, file },
          })
        );

        const viewFragment = editor.data.processor.toView(
          `<figure class="media"><video controls src="${blobUrl}"></video></figure>`
        );

        const modelFragment = editor.data.toModel(viewFragment);
        editor.model.insertContent(modelFragment);
      };

      input.click();
    });

    return view;
  });
}

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onPendingChange?: (pending: boolean) => void;
  onRegisterPendingFile?: (blobUrl: string, file: File) => void;
  readOnly?: boolean;
}

const emptySubscribe = () => () => {};
export function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  onPendingChange,
  onRegisterPendingFile,
  readOnly = false,
}: RichTextEditorProps) {
  const isMounted = useIsMounted();

  const editorRef = useRef<ClassicEditor | null>(null);

  // Media modal
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaItems, setMediaItems] = useState<Media[]>([]);

  // Media search
  const [mediaSearch, setMediaSearch] = useState('');
  const [appliedMediaSearch, setAppliedMediaSearch] = useState('');

  // Media pagination
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(10);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaTotalPages, setMediaTotalPages] = useState(1);

  // =====================================================
  // LOAD MEDIA LIBRARY
  // =====================================================

  const loadMediaLibrary = useCallback(async () => {
    setMediaLoading(true);

    try {
      const { items, meta } = await mediaService.getMediaList({
        fileType: 'image',
        keyword: appliedMediaSearch,
        page: mediaPage,
        size: mediaPageSize,
      });

      setMediaItems(items);
      setMediaTotal(meta?.total ?? items.length);
      setMediaTotalPages(Math.max(1, meta?.pages ?? 1));
    } catch {
      setMediaItems([]);
      setMediaTotal(0);
      setMediaTotalPages(1);
    } finally {
      setMediaLoading(false);
    }
  }, [mediaPage, mediaPageSize, appliedMediaSearch]);

  useEffect(() => {
    if (!mediaModalOpen) return;

    void loadMediaLibrary();
  }, [mediaModalOpen, loadMediaLibrary]);

  // =====================================================
  // OPEN MEDIA LIBRARY
  // =====================================================

  const openMediaLibrary = useCallback(() => {
    setMediaSearch('');
    setAppliedMediaSearch('');
    setMediaPage(1);
    setMediaModalOpen(true);
  }, []);

  useEffect(() => {
    const handler = () => openMediaLibrary();

    window.addEventListener('ckeditor:open-media-library', handler);

    return () => {
      window.removeEventListener('ckeditor:open-media-library', handler);
    };
  }, [openMediaLibrary]);

  // =====================================================
  // REGISTER PENDING FILE
  // =====================================================

  const registerPendingFileRef = useRef(onRegisterPendingFile);

  useEffect(() => {
    registerPendingFileRef.current = onRegisterPendingFile;
  }, [onRegisterPendingFile]);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          blobUrl: string;
          file: File;
        }>
      ).detail;

      if (detail?.blobUrl && detail?.file) {
        registerPendingFileRef.current?.(detail.blobUrl, detail.file);
      }
    };

    window.addEventListener('ckeditor:register-pending-file', handler);

    return () => {
      window.removeEventListener('ckeditor:register-pending-file', handler);
    };
  }, []);

  // =====================================================
  // SELECT MEDIA
  // =====================================================

  const handleSelectMedia = (media: Media) => {
    const editor = editorRef.current;

    if (!editor) return;

    const url = media.filePath || `/api/v1/media/${media.mediaId}/view`;

    if (media.fileType?.startsWith('video/')) {
      const viewFragment = editor.data.processor.toView(
        `<figure class="media"><video controls src="${url}"></video></figure>`
      );

      const modelFragment = editor.data.toModel(viewFragment);
      editor.model.insertContent(modelFragment);
    } else {
      editor.execute('insertImage', {
        source: url,
      });
    }

    setMediaModalOpen(false);
  };

  // =====================================================
  // READ ONLY
  // =====================================================

  useEffect(() => {
    const editor = editorRef.current;

    if (!editor) return;

    if (readOnly) {
      editor.enableReadOnlyMode('post-readonly');
    } else {
      editor.disableReadOnlyMode('post-readonly');
    }
  }, [readOnly]);

  if (!isMounted) {
    return <div className="min-h-[600px] animate-pulse rounded-xl border bg-slate-50" />;
  }

  return (
    <div className="prose w-full max-w-none">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .ck-editor__editable_inline {
              min-height: 600px !important;
              padding: 2rem !important;
              font-size: 1rem !important;
              line-height: 1.75 !important;
            }

            .ck-editor__editable_inline:focus {
              border-color: transparent !important;
              box-shadow: none !important;
              outline: none !important;
            }
          `,
        }}
      />

      <CKEditor
        editor={ClassicEditor}
        data={value}
        onChange={(_event, editor) => {
          onChange(editor.getData());
        }}
        onReady={(editor) => {
          editorRef.current = editor;

          if (readOnly) {
            editor.enableReadOnlyMode('post-readonly');
          }

          const pending = editor.plugins.get(PendingActions);

          pending.on('change:hasAny', () => {
            onPendingChange?.(pending.hasAny);
          });
        }}
        onAfterDestroy={() => {
          editorRef.current = null;
          onPendingChange?.(false);
        }}
        config={{
          extraPlugins: [mediaUploadPlugin, videoUploadPlugin, mediaLibraryPlugin],
          mediaEmbed: {
            previewsInData: true,
          },
          htmlSupport: {
            allow: [
              {
                name: /^(video|source)$/,
                attributes: true,
                classes: true,
                styles: true,
              },
            ],
          },
          licenseKey: 'GPL',
          plugins: CKEDITOR_PLUGINS,
          toolbar: {
            items: CKEDITOR_TOOLBAR_ITEMS,
            shouldNotGroupWhenFull: true,
          },
          placeholder: placeholder || 'Viết nội dung bài viết...',
          heading: CKEDITOR_HEADING_CONFIG,
          image: CKEDITOR_IMAGE_CONFIG,
          table: {
            contentToolbar: [
              'tableColumn',
              'tableRow',
              'mergeTableCells',
              '|',
              'tableProperties',
              'tableCellProperties',
            ],
          },
          link: {
            decorators: {
              openInNewTab: {
                mode: 'manual',
                label: 'Mở link ở tab mới (Chuẩn SEO)',
                attributes: {
                  target: '_blank',
                  rel: 'noopener noreferrer',
                },
              },
            },
          },
        }}
      />

      <PostMediaLibraryModal
        open={mediaModalOpen}
        loading={mediaLoading}
        items={mediaItems}
        search={mediaSearch}
        onSearchChange={setMediaSearch}
        onSearch={(keyword) => {
          setAppliedMediaSearch(keyword);
          setMediaPage(1);
        }}
        page={mediaPage}
        pageSize={mediaPageSize}
        totalItems={mediaTotal}
        totalPages={mediaTotalPages}
        onPageChange={setMediaPage}
        onPageSizeChange={(size) => {
          setMediaPageSize(size);
          setMediaPage(1);
        }}
        onClose={() => setMediaModalOpen(false)}
        onSelect={handleSelectMedia}
      />
    </div>
  );
}
