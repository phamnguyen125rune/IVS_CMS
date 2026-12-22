'use client';

import { useEffect, useState } from 'react';

import { permissionService } from '@/services/permission.service';

export interface PostPermissions {
  view: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
  reviewView: boolean;
  reviewCreate: boolean;
}

const EMPTY_PERMISSIONS: PostPermissions = {
  view: false,
  create: false,
  update: false,
  delete: false,
  reviewView: false,
  reviewCreate: false,
};

const PERMISSION_CHECKS: Array<[keyof PostPermissions, string, string]> = [
  ['view', 'post', 'VIEW'],
  ['create', 'post', 'CREATE'],
  ['update', 'post', 'UPDATE'],
  ['delete', 'post', 'DELETE'],
  ['reviewView', 'post-review', 'VIEW'],
  ['reviewCreate', 'post-review', 'CREATE'],
];

export function usePostPermissions() {
  const [permissions, setPermissions] = useState(EMPTY_PERMISSIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    Promise.all(
      PERMISSION_CHECKS.map(async ([key, apiLink, actionName]) => [
        key,
        await permissionService.checkPermission({ apiLink, actionName }),
      ] as const)
    )
      .then((results) => {
        if (!active) return;
        setPermissions(
          results.reduce<PostPermissions>(
            (resolved, [key, value]) => ({ ...resolved, [key]: value }),
            { ...EMPTY_PERMISSIONS }
          )
        );
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(
          reason instanceof Error ? reason.message : 'Không thể xác minh quyền bài viết.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { permissions, loading, error };
}
