export interface Media {
  mediaId: number;
  fileName: string;
  filePath: string;
  fileType?: string;
  mimeType?: string;
  fileSize?: number;
  uploadedAt?: string;
  uploadedBy?: string;
}

export interface MediaPagination {
  page: number;
  size: number;
  total: number;
  pages: number;
}

export type MediaResponse =
  | Media[]
  | {
      result?: Media[];
      data?: Media[];
      meta?: MediaPagination;
    };

export type ViewMode = 'grid' | 'list';
