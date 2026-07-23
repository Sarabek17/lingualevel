import type { ComponentType } from 'react';
import type { QuestionResponse, QuestionType } from '@/shared/api/types';
import type { QuestionProps } from './types';
import { McqQuestion } from './McqQuestion';
import { TrueFalseQuestion } from './TrueFalseQuestion';
import { GapFillQuestion } from './GapFillQuestion';
import { MatchingQuestion } from './MatchingQuestion';
import { OrderingQuestion } from './OrderingQuestion';

/**
 * Savol turi -> komponent. Yangi tur qo'shish = 1 komponent + 1 qator shu yerda
 * (va backend'da 1 grader). Boshqa joyga tegilmaydi.
 * writing/speaking — alohida oqim; test ichida uchrasa placeholder ko'rsatiladi (null).
 */
export const questionRegistry: Partial<Record<QuestionType, ComponentType<QuestionProps>>> = {
  mcq_single: McqQuestion,
  mcq_multi: McqQuestion,
  true_false: TrueFalseQuestion,
  gap_fill: GapFillQuestion,
  matching: MatchingQuestion,
  ordering: OrderingQuestion,
};

/** Javob berilganmi (Continue tugmasini yoqish uchun). */
export function hasAnswer(type: QuestionType, value: QuestionResponse | undefined): boolean {
  if (!value) return false;
  switch (type) {
    case 'mcq_single':
    case 'mcq_multi': {
      const v = value as { selected_option_ids?: string[] };
      return Boolean(v.selected_option_ids && v.selected_option_ids.length > 0);
    }
    case 'true_false':
      return typeof (value as { answer?: boolean }).answer === 'boolean';
    case 'gap_fill': {
      const v = value as { answers?: Record<string, string> };
      const vals = v.answers ? Object.values(v.answers) : [];
      return vals.length > 0 && vals.every((s) => s.trim().length > 0);
    }
    case 'matching': {
      const v = value as { matches?: Record<string, string> };
      return Boolean(v.matches && Object.keys(v.matches).length > 0);
    }
    case 'ordering': {
      const v = value as { order?: string[] };
      return Boolean(v.order && v.order.length > 0);
    }
    default:
      return true; // writing/speaking — bloklamaymiz
  }
}
