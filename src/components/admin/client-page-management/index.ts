export {
  ClientPageShell,
  ClientPageSplitLayout,
  type ClientPageShellProps,
  type ClientPageSplitLayoutProps,
} from './ClientPageShell';
export {
  ClientPageActionBar,
  type ClientPageActionBarProps,
  type ClientPageExtraAction,
} from './ClientPageActionBar';
export { ClientPageSectionCard, type ClientPageSectionCardProps } from './ClientPageSectionCard';
export {
  ClientPageCollectionItem,
  ClientPageEmptyState,
  type ClientPageCollectionItemProps,
  type ClientPageEmptyStateProps,
} from './ClientPageCollectionItem';
export { ClientPagePreviewPane, type ClientPagePreviewPaneProps } from './ClientPagePreviewPane';
export { ClientPageSaveBar, type ClientPageSaveBarProps } from './ClientPageSaveBar';
export { ClientPageSkeleton, type ClientPageSkeletonProps } from './ClientPageSkeleton';

// Tái sử dụng trực tiếp các common từ list-management để đồng bộ tuyệt đối giữa 2 theme
export { ListTabs, type ListTabItem, type ListTabsProps } from '@/components/admin/list-management';
export { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
