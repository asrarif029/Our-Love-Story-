import type { MemoryCategory } from '../types/story.ts';

export const DEFAULT_MEMORY_CATEGORIES: MemoryCategory[] = [
  { id: 'default-memories', name: 'Memories', nameBn: 'স্মৃতি', sortOrder: 1 },
  { id: 'default-timeline', name: 'Timeline', nameBn: 'পথচলা', sortOrder: 2 },
  { id: 'default-letters', name: 'Letters', nameBn: 'চিঠি', sortOrder: 3 },
  { id: 'default-music', name: 'Music', nameBn: 'সুর', sortOrder: 4 },
  { id: 'default-future', name: 'Future', nameBn: 'আগামী', sortOrder: 5 },
];
