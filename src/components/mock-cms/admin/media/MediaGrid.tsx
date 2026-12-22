'use client';

import { Media } from '@/types/media.type';
import MediaCard from './MediaCard';

import '@/components/layout/admin/media_styles/MediaGrid.css';

interface MediaGridProps {
  groups: [string, Media[]][];
  onPreview: (item: Media) => void;
  onDownload: (item: Media) => void;
  onDelete: (id: number) => void;
}

export default function MediaGrid({ groups, onPreview, onDownload, onDelete }: MediaGridProps) {
  return (
    <div className="cms-media-grid">
      {groups.map(([date, items]) => (
        <div key={date} className="cms-media-grid__group">
          <h2 className="cms-media-grid__title">{date}</h2>

          <div className="cms-media-grid__items">
            {items.map((item) => (
              <MediaCard
                key={item.mediaId}
                item={item}
                onPreview={onPreview}
                onDownload={onDownload}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
