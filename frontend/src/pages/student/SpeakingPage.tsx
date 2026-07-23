import { useSearchParams } from 'react-router-dom';
import { SpeakingRecorder } from '@/features/speaking-recorder/components/SpeakingRecorder';

export function SpeakingPage() {
  const [params] = useSearchParams();
  const lessonId = params.get('lesson');
  return <SpeakingRecorder lessonId={lessonId} />;
}
