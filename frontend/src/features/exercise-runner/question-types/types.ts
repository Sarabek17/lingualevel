import type { QuestionPublic, QuestionResponse } from '@/shared/api/types';

/** Har bir savol-turi komponenti shu propslarni oladi (backend grader'lari bilan simmetrik). */
export interface QuestionProps {
  question: QuestionPublic;
  value: QuestionResponse | undefined;
  onChange: (response: QuestionResponse) => void;
}
