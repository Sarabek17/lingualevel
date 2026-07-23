import { useSearchParams } from 'react-router-dom';
import { WritingWorkbench } from '@/features/writing-workbench/components/WritingWorkbench';

export function WritingPage() {
  const [params] = useSearchParams();
  const lessonId = params.get('lesson');
  return <WritingWorkbench lessonId={lessonId} />;
}
