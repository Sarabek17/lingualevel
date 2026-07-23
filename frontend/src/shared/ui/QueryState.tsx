import type { ReactNode } from 'react';
import { errorMessage } from '@/app/i18n';
import { isApiError } from '@/shared/api/client';
import { CenteredSpinner } from './Spinner';
import { EmptyState } from './EmptyState';
import { Button } from './Button';
import { t } from '@/app/i18n';

interface QueryStateProps {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  onRetry?: () => void;
  loadingLabel?: string;
  children: ReactNode;
}

/** Loading/error holatlarini bir joyda hal qiladi; aks holda children. */
export function QueryState({
  isLoading,
  isError,
  error,
  onRetry,
  loadingLabel,
  children,
}: QueryStateProps) {
  if (isLoading) return <CenteredSpinner label={loadingLabel ?? t('common.loading')} />;
  if (isError) {
    const msg = isApiError(error) ? errorMessage(error.code, error.message) : t('common.error');
    return (
      <EmptyState
        icon="😕"
        title={t('common.error')}
        description={msg}
        action={
          onRetry ? (
            <Button variant="ghost" onClick={onRetry}>
              {t('common.retry')}
            </Button>
          ) : undefined
        }
      />
    );
  }
  return <>{children}</>;
}
