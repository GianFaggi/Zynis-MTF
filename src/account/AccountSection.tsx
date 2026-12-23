import { ChevronRight } from 'lucide-react'
import { Segmented } from '../components/ui/Segmented'
import { useT } from '../i18n'
import { useAppStore } from '../store/appStore'
import { SyncStatus } from '../sync/SyncStatus'
import { useAccountStore } from './accountStore'

type AccountSectionProps = {
  /** Settings closes first, then the Account sheet opens: two sheets are never open at once. */
  onOpen: () => void
}

/**
 * The Account group of the Settings sheet: who is signed in and, then, the sync status (#37) and whether MTF fetches on
 * arrival (#57), read from the device, so it shows with no connection. Opening Settings makes no request; only the Account
 * sheet does.
 */
export function AccountSection({ onOpen }: AccountSectionProps) {
  const t = useT()
  const email = useAccountStore((state) => state.email)

  return (
    <div className="flex flex-col gap-2 py-2">
      <span className="text-xs font-semibold tracking-[0.08em] text-pencil uppercase">{t('account')}</span>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] bg-hover px-3.5 py-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <strong className="block truncate font-semibold">{email ?? t('accountSignInRow')}</strong>
          <span className="block text-[13.5px] text-pencil">{email ? t('accountSignedInRow') : t('accountLocalNote')}</span>
        </span>
        <ChevronRight size={18} aria-hidden="true" className="flex-none text-pencil" />
      </button>
      {email && (
        <>
          <SyncStatus />
          <FetchOnArrival />
        </>
      )}
    </div>
  )
}

/** "Traer lo nuevo al entrar" (#57). Only here, not in the Account sheet: one setting, one place. Switching it makes no request. */
function FetchOnArrival() {
  const t = useT()
  const fetchOnArrival = useAppStore((state) => state.fetchOnArrival)
  const setFetchOnArrival = useAppStore((state) => state.setFetchOnArrival)

  return (
    <div className="flex flex-col gap-2 pt-1">
      <span className="text-sm font-semibold">{t('fetchOnArrival')}</span>
      <Segmented
        label={t('fetchOnArrival')}
        options={[
          { value: 'no', label: t('no') },
          { value: 'yes', label: t('yes') },
        ]}
        value={fetchOnArrival ? 'yes' : 'no'}
        onChange={(value) => setFetchOnArrival(value === 'yes')}
      />
      {!fetchOnArrival && <p className="max-w-[52ch] text-[13.5px] text-pencil">{t('fetchOnArrivalOff')}</p>}
    </div>
  )
}
