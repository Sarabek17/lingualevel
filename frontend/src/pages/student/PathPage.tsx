import { useParams } from 'react-router-dom';
import { useLearningPath } from '@/features/learning-path/api/pathApi';
import { PathView } from '@/features/learning-path/components/PathView';
import { QueryState } from '@/shared/ui';

export function PathPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { data, isLoading, isError, error, refetch } = useLearningPath(courseId);

  return (
    <QueryState
      isLoading={isLoading}
      isError={isError}
      error={error}
      onRetry={() => refetch()}
    >
      {data && <PathView path={data} />}
    </QueryState>
  );
}
