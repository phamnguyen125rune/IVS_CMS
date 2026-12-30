import {
  ButtonView,
  FileRepository,
  type Editor,
  type FileLoader,
  type UploadAdapter,
} from 'ckeditor5';

import { mediaService } from '@/services/media.service';
import { getMediaViewUrl, validateImageFile } from '@/utils/media';

export type RegisterPendingFile = (blobUrl: string, file: File) => void;

export interface EditorMediaHandlers {
  openMediaLibrary?: () => void;
  registerPendingFile?: RegisterPendingFile;
}

export const editorHandlersMap = new WeakMap<Editor, EditorMediaHandlers>();

class MediaUploadAdapter implements UploadAdapter {
  private controller = new AbortController();

  constructor(
    private loader: FileLoader,
    private getRegisterPendingFile: () => RegisterPendingFile | undefined
  ) {}

  async upload() {
    const file = await this.loader.file;

    if (this.controller.signal.aborted) {
      throw new Error('Đã hủy tải ảnh.');
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    const registerPending = this.getRegisterPendingFile();
    if (registerPending && file) {
      const blobUrl = URL.createObjectURL(file);
      registerPending(blobUrl, file);
      return { default: blobUrl };
    }

    const media = await mediaService.uploadMedia(file as File, this.controller.signal);
    return {
      default: getMediaViewUrl(media.mediaId, media.filePath),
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
      editorHandlersMap.get(editor)?.openMediaLibrary?.();
    });

    return view;
  });
}

function mediaUploadPlugin(editor: Editor) {
  editor.plugins.get(FileRepository).createUploadAdapter = (loader) =>
    new MediaUploadAdapter(loader, () => editorHandlersMap.get(editor)?.registerPendingFile);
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
        editorHandlersMap.get(editor)?.registerPendingFile?.(blobUrl, file);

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

export const CKEDITOR_EXTRA_PLUGINS = [
  mediaUploadPlugin,
  videoUploadPlugin,
  mediaLibraryPlugin,
];
