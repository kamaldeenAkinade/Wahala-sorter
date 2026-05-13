export const COLUMNS = {
  NOW: 'now',
  SOON: 'soon',
  LATER: 'later',
} as const;

export const COLUMN_NAMES = [
  COLUMNS.NOW,
  COLUMNS.SOON,
  COLUMNS.LATER,
] as const;

export type ColumnType = typeof COLUMN_NAMES[number];

export const COLUMN_LABELS: Record<ColumnType, string> = {
  [COLUMNS.NOW]: 'Now',
  [COLUMNS.SOON]: 'Soon',
  [COLUMNS.LATER]: 'Later',
};
