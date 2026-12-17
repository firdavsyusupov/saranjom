import { Button } from '@/components/ui/button'
import { FullPage } from './Backdrop'
import { EmptyState } from './Page'
import { usePrefs } from './prefs'
import ShelfPicture from './ShelfPicture'

// A page of ours broke while drawing itself (router.tsx). What was saved is on the server, untouched; opening
// the page again is also the cure when a release has replaced the files this tab was opened with.
export default function Crash() {
  const { t } = usePrefs()
  return (
    <EmptyState
      icon={<ShelfPicture kind="broken" />}
      title={t('crash')}
      text={t('crashText')}
      action={<Button variant="secondary" onClick={() => window.location.reload()}>{t('reload')}</Button>}
    />
  )
}

// the app's frame itself broke, so the message stands alone
export function FullCrash() {
  return (
    <FullPage>
      <Crash />
    </FullPage>
  )
}
