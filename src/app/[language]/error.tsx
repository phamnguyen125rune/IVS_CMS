'use client';

import { useEffect } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

import { LocalizedLink } from '@/components/navigation/LocalizedLink';
import { Button, Card } from '@/components/ui';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error('Unhandled route error:', error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-surface-secondary px-4 py-12">
      <Card className="w-full max-w-md text-center" padding="lg">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-error-light text-error">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>

        <h1 className="font-display text-xl font-bold text-text">Đã có lỗi xảy ra</h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          Không thể hiển thị nội dung trang này lúc này. Bạn có thể thử tải lại hoặc quay về trang
          chủ.
        </p>

        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button variant="primary" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Thử lại
          </Button>
          <LocalizedLink
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-text transition-colors hover:bg-hover"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Về trang chủ
          </LocalizedLink>
        </div>
      </Card>
    </div>
  );
}
