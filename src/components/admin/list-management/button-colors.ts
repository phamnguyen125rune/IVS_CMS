import type { CSSProperties } from 'react';

export const LIST_BUTTON_STYLES: Record<
  | 'primary'
  | 'info'
  | 'warning'
  | 'warningLight'
  | 'success'
  | 'danger'
  | 'dangerLight'
  | 'secondary'
  | 'sortOutline'
  | 'light'
  | 'orange'
  | 'indigo'
  | 'pink'
  | 'deepOrange'
  | 'aqua'
  | 'dark'
  | 'black'
  | 'purple'
  | 'blue'
  | 'brown'
  | 'blueGray',
  CSSProperties
> = {
  primary: { backgroundColor: '#2563EB', color: '#FFFFFF' },
  info: { backgroundColor: '#0891B2', color: '#FFFFFF' },
  warning: { backgroundColor: '#D97706', color: '#FFFFFF' },
  warningLight: { backgroundColor: '#F59E0B', color: '#422006' },
  success: { backgroundColor: '#16A34A', color: '#FFFFFF' },
  danger: { backgroundColor: '#DC2626', color: '#FFFFFF' },
  dangerLight: { backgroundColor: '#EF4444', color: '#FFFFFF' },
  secondary: { backgroundColor: '#a4abb6', borderColor: '#64748B', color: '#FFFFFF' },
  sortOutline: { backgroundColor: 'transparent', borderColor: '#6366F1', color: '#6366F1' },
  light: { backgroundColor: '#F8FAFC', borderColor: '#CBD5E1', color: '#1E293B' },
  orange: { backgroundColor: '#F07B2D', color: '#FFFFFF' },
  indigo: { backgroundColor: '#5B21F5', color: '#FFFFFF' },
  pink: { backgroundColor: '#D6457F', color: '#FFFFFF' },
  deepOrange: { backgroundColor: '#F2AC8E', color: '#431407' },
  aqua: { backgroundColor: '#69BFE8', color: '#0F172A' },
  dark: { backgroundColor: '#343A40', color: '#FFFFFF' },
  black: { backgroundColor: '#000000', color: '#FFFFFF' },
  purple: { backgroundColor: '#6B4BB0', color: '#FFFFFF' },
  blue: { backgroundColor: '#2A7CEB', color: '#FFFFFF' },
  brown: { backgroundColor: '#9A805B', color: '#FFFFFF' },
  blueGray: { backgroundColor: '#3D4E6B', color: '#FFFFFF' },
};
