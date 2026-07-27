import type { CEFRLevel, SkillType, UserRole } from '@/shared/api/types';

export const CEFR_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const USER_ROLES: UserRole[] = ['student', 'teacher', 'admin'];

export const SKILL_ICONS: Record<SkillType, string> = {
  listening: '🎧',
  reading: '📖',
  writing: '✍️',
  speaking: '🎙️',
  grammar: '🔤',
  vocabulary: '📚',
  mixed: '🎯',
};

// Ko'nikma nomlari — dars yaratish/ko'rsatishda ikonka bilan chiroyli yorliq.
export const SKILL_LABELS: Record<SkillType, string> = {
  listening: 'Listening (Tinglash)',
  reading: 'Reading (O‘qish)',
  writing: 'Writing (Yozish)',
  speaking: 'Speaking (Gapirish)',
  grammar: 'Grammar (Grammatika)',
  vocabulary: 'Vocabulary (So‘z boyligi)',
  mixed: 'Mixed (Aralash)',
};

export const SKILL_COLORS: Record<SkillType, string> = {
  listening: '#1cb0f6',
  reading: '#ce82ff',
  writing: '#ff9600',
  speaking: '#ff4b4b',
  grammar: '#2ec4b6',
  vocabulary: '#58cc02',
  mixed: '#a560ff',
};

// SRS baholash: 0..5 sifat -> do'stona yorliqlar (Anki uslubi)
export const REVIEW_GRADES = [
  { quality: 1, labelKey: 'vocab.again', color: '#ff4b4b' },
  { quality: 3, labelKey: 'vocab.hard', color: '#ff9600' },
  { quality: 4, labelKey: 'vocab.good', color: '#1cb0f6' },
  { quality: 5, labelKey: 'vocab.easy', color: '#58cc02' },
] as const;
