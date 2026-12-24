'use client';

import { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, Loader2, Minus, Plus, X } from 'lucide-react';

import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const pdfOptions = {
  standardFontDataUrl: '/standard_fonts/',
};

interface PdfViewerProps {
  fileUrl: string;
  fileName?: string;
  onClose: () => void;
}

export default function PdfViewer({
  fileUrl,
  fileName,
  onClose,
}: PdfViewerProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);
  const [pageWidth, setPageWidth] = useState(760);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const pdfContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateWidth = () => {
      setPageWidth(Math.max(280, Math.min(760, window.innerWidth - 64)));
    };

    updateWidth();
    window.addEventListener('resize', updateWidth);

    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Cuộn vùng xem PDF về đầu khi chuyển trang
  useEffect(() => {
    if (pdfContainerRef.current) {
      pdfContainerRef.current.scrollTop = 0;
    }
  }, [pageNumber]);

  const handleLoadSuccess = (pdf: PDFDocumentProxy) => {
    setNumPages(pdf.numPages);
    setLoading(false);
    setError('');
  };

  const handleLoadError = (err: Error) => {
    setLoading(false);
    setError(
      err.message.includes('401')
        ? 'Máy chủ từ chối quyền truy cập CV (HTTP 401). Cần kiểm tra quyền truy cập file trên Cloudinary hoặc API backend.'
        : `Không thể tải file PDF: ${err.message}`
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div
          className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3 sm:px-6"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold sm:text-base">
              {fileName || 'Xem CV'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{ color: 'var(--text-secondary)' }}
            title="Đóng"
          >
            <X size={19} />
          </button>
        </div>

        <div
          className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-b px-3 py-2"
          style={{
            borderColor: 'var(--border)',
            background: 'var(--surface-secondary)',
          }}
        >
          <button
            type="button"
            disabled={pageNumber <= 1 || loading}
            onClick={() => setPageNumber((page) => Math.max(1, page - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-40"
            style={{ borderColor: 'var(--border)' }}
            title="Trang trước"
          >
            <ChevronLeft size={17} />
          </button>

          <span className="min-w-20 text-center text-xs">
            {numPages > 0 ? `${pageNumber} / ${numPages}` : '—'}
          </span>

          <button
            type="button"
            disabled={pageNumber >= numPages || loading}
            onClick={() => setPageNumber((page) => Math.min(numPages, page + 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-40"
            style={{ borderColor: 'var(--border)' }}
            title="Trang tiếp"
          >
            <ChevronRight size={17} />
          </button>

          <div className="mx-1 h-5 w-px" style={{ background: 'var(--border)' }} />

          <button
            type="button"
            disabled={scale <= 0.6}
            onClick={() =>
              setScale((value) => Math.max(0.6, +(value - 0.1).toFixed(1)))
            }
            className="flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-40"
            style={{ borderColor: 'var(--border)' }}
            title="Thu nhỏ"
          >
            <Minus size={15} />
          </button>

          <span className="w-12 text-center text-xs">
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            disabled={scale >= 2}
            onClick={() =>
              setScale((value) => Math.min(2, +(value + 0.1).toFixed(1)))
            }
            className="flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-40"
            style={{ borderColor: 'var(--border)' }}
            title="Phóng to"
          >
            <Plus size={15} />
          </button>
        </div>

        <div
          ref={pdfContainerRef}
          className="min-h-0 flex-1 overflow-auto p-3 sm:p-5"
          style={{ background: 'var(--surface-secondary)' }}
        >
          {loading && (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3">
              <Loader2
                size={28}
                className="animate-spin"
                style={{ color: 'var(--primary)' }}
              />
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Đang tải CV...
              </p>
            </div>
          )}

          {error && (
            <div className="mx-auto mt-10 max-w-xl rounded-xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-700">
              {error}
            </div>
          )}

          <Document
            file={fileUrl}
            options={pdfOptions}
            onLoadSuccess={handleLoadSuccess}
            onLoadError={handleLoadError}
            loading={null}
            error={null}
            noData="Không có dữ liệu PDF."
          >
            {!error && (
              <div className="flex justify-center">
                <Page
                  pageNumber={pageNumber}
                  width={pageWidth}
                  scale={scale}
                  renderTextLayer
                  renderAnnotationLayer
                  loading={
                    <div className="flex min-h-64 items-center justify-center">
                      <Loader2 size={24} className="animate-spin" />
                    </div>
                  }
                />
              </div>
            )}
          </Document>
        </div>
      </div>
    </div>
  );
}