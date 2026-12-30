import type { Lang } from './site';

// Portfolio reel and shipped work. The "Work" page and its menu item appear once this list has an entry.
// Only add material the author is allowed to show: nothing under NDA.
export interface WorkItem {
  title: Record<Lang, string>;
  role: Record<Lang, string>;
  text: Record<Lang, string>;
  year: number;
  /** File name in public/media without extension. */
  clip?: string;
  /** YouTube video id, loaded only after a click. */
  youtube?: string;
}

export const work: WorkItem[] = [];
