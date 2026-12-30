'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import { ClassicEditor, PendingActions } from 'ckeditor5';
import 'ckeditor5/ckeditor5.css';

import type { Media } from '@/types/media.type';
import { getMediaViewUrl } from '@/utils/media';

import { useEditorMediaLibrary } from '../hooks/useEditorMediaLibrary';
import PostMediaLibraryModal from './PostMediaLibraryModal';
import {
  CKEDITOR_HEADING_CONFIG,
  CKEDITOR_IMAGE_CONFIG,
  CKEDITOR_PLUGINS,
  CKEDITOR_TOOLBAR_ITEMS,
} from './richTextEditor.config';
import {
  CKEDITOR_EXTRA_PLUGINS,
  editorHandlersMap,
  type RegisterPendingFile,
} from './richTextEditor.plugins';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onPendingChange?: (pending: boolean) => void;
  onRegisterPendingFile?: RegisterPendingFile;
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
  const mediaLibrary = useEditorMediaLibrary();

  useEffect(() => {
    if (!editorRef.current) return;
    editorHandlersMap.set(editorRef.current, {
      openMediaLibrary: mediaLibrary.openLibrary,
      registerPendingFile: onRegisterPendingFile,
    });
  }, [mediaLibrary.openLibrary, onRegisterPendingFile]);

  const handleSelectMedia = (media: Media) => {
    const editor = editorRef.current;
    if (!editor) return;

    const url = getMediaViewUrl(media.mediaId, media.filePath);

    if (media.fileType?.startsWith('video/')) {
      const viewFragment = editor.data.processor.toView(
        `<figure class="media"><video controls src="${url}"></video></figure>`
      );
      const modelFragment = editor.data.toModel(viewFragment);
      editor.model.insertContent(modelFragment);
    } else {
      editor.execute('insertImage', { source: url });
    }

    mediaLibrary.closeLibrary();
  };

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
    return <div className="min-h-[600px] animate-pulse rounded-xl border bg-surface-secondary" />;
  }

  return (
    <div className="prose w-full max-w-none">
      <CKEditor
        editor={ClassicEditor}
        data={value}
        onChange={(_event, editor) => {
          onChange(editor.getData());
        }}
        onReady={(editor) => {
          editorRef.current = editor;
          editorHandlersMap.set(editor, {
            openMediaLibrary: mediaLibrary.openLibrary,
            registerPendingFile: onRegisterPendingFile,
          });

          if (readOnly) {
            editor.enableReadOnlyMode('post-readonly');
          }

          const pending = editor.plugins.get(PendingActions);
          pending.on('change:hasAny', () => {
            onPendingChange?.(pending.hasAny);
          });
        }}
        onAfterDestroy={() => {
          if (editorRef.current) {
            editorHandlersMap.delete(editorRef.current);
          }
          editorRef.current = null;
          onPendingChange?.(false);
        }}
        config={{
          extraPlugins: CKEDITOR_EXTRA_PLUGINS,
          mediaEmbed: { previewsInData: true },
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
        open={mediaLibrary.open}
        loading={mediaLibrary.loading}
        items={mediaLibrary.items}
        search={mediaLibrary.search}
        onSearchChange={mediaLibrary.setSearch}
        onSearch={mediaLibrary.submitSearch}
        page={mediaLibrary.page}
        pageSize={mediaLibrary.pageSize}
        totalItems={mediaLibrary.totalItems}
        totalPages={mediaLibrary.totalPages}
        onPageChange={mediaLibrary.setPage}
        onPageSizeChange={mediaLibrary.changePageSize}
        onClose={mediaLibrary.closeLibrary}
        onSelect={handleSelectMedia}
      />
    </div>
  );
}
