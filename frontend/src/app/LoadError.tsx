import { Button } from '@/components/ui/button'
import { ApiError } from './api'
import type { Key } from './i18n'
import { EmptyState } from './Page'
import { usePrefs } from './prefs'
import ShelfPicture from './ShelfPicture'

// What a page shows when its data didn't load. `missing` is the title for a record that isn't there (a 404, or
// an address that isn't a number); anything else is a lost connection, with a retry. `bare` inside a panel.
export default function LoadError({ error, missing, retry, bare }: { error: unknown; missing?: Key; retry: () => void; bare?: boolean }) {
  const { t } = usePrefs()
  if (missing && error instanceof ApiError && (error.status === 404 || error.status === 422))
    return <EmptyState bare={bare} icon={<ShelfPicture kind="missing" />} title={t(missing)} text={t('recordNotFoundText')} />
  return (
    <EmptyState
      bare={bare}
      icon={<ShelfPicture kind="offline" />}
      title={t('offline')}
      text={t('offlineText')}
      action={<Button variant="secondary" onClick={retry}>{t('retry')}</Button>}
    />
  )
}
