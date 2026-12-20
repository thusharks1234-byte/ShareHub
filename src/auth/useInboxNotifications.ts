import { useContext } from 'react'
import { InboxNotificationsContext } from './InboxNotificationsProvider'

export function useInboxNotifications() {
  const value = useContext(InboxNotificationsContext)
  if (!value) throw new Error('useInboxNotifications must be used inside InboxNotificationsProvider.')
  return value
}
