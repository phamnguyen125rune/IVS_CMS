'use client';

import { Media } from '@/types/media.type';

interface VideoPreviewProps {
    file: Media;
}

export default function VideoPreview({ file }: VideoPreviewProps) {
    const viewUrl = `/api/v1/media/${file.mediaId}/view`;

    return (
        <div className="flex h-full w-full items-center justify-center bg-black p-4">
            <video controls preload="metadata" className="max-h-full max-w-full rounded-lg">
            <source src={viewUrl} type={file.mimeType || 'video/mp4'} />
            Trình duyệt không hỗ trợ phát video.
            </video>
        </div>
    );
}