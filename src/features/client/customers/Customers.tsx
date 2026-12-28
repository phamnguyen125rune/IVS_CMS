'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/utils/api-client';
import CustomersView from './CustomersView';

interface Collaborator {
  collabId: number;
  collabName: string;
  description?: string;
  position: number;
  companyImage: string;
  visible: boolean;
}

interface CollaboratorSetting {
  settingId: number;
  columnsPerRow: number;
  updatedAt: string;
  updatedBy: number | null;
}

export default function Customers() {
  const [partners, setPartners] = useState<Collaborator[]>([]);
  const [columnsPerRow, setColumnsPerRow] = useState(3);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        /*
         * Load collaborators first.
         * Settings are optional because the page can still work
         * with the default 3-column layout.
         */
        const collaboratorResult = await apiFetch<Collaborator[] | { data?: Collaborator[] }>(
          '/api/v1/collaborator'
        );

        const collaboratorData = Array.isArray(collaboratorResult)
          ? collaboratorResult
          : (collaboratorResult.data ?? []);

        setPartners(
          collaboratorData
            .filter((partner) => partner.visible)
            .sort((a, b) => a.position - b.position)
        );

        /*
         * Collaborator settings are optional.
         * If this API returns 500, keep the default value of 3
         * instead of making the entire page fail.
         */
        try {
          const settingResult = await apiFetch<CollaboratorSetting>(
            '/api/v1/collaborator-settings'
          );

          if (settingResult.columnsPerRow >= 2 && settingResult.columnsPerRow <= 6) {
            setColumnsPerRow(settingResult.columnsPerRow);
          }
        } catch (settingError) {
          console.warn(
            'Không thể tải cấu hình hiển thị đối tác. Sử dụng mặc định 3 cột.',
            settingError
          );
        }
      } catch (error) {
        console.error('Load collaborators error:', error);
        setPartners([]);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  return <CustomersView partners={partners} columnsPerRow={columnsPerRow} loading={loading} />;
}
