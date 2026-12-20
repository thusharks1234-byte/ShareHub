import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from './useAuth'
import { getMyConversations } from '../services/conversations.service'
import { subscribeToInboxMessages } from '../services/messages.service'
import { getSupabaseClient } from '../lib/supabase/client'
import { useToast } from '../components/ui/ToastContext'

interface InboxNotificationsValue {
  unreadCount: number
  revision: number
  notificationsEnabled: boolean
  enableNotifications: () => Promise<boolean>
}

// The context is consumed by the companion hook module.
// eslint-disable-next-line react-refresh/only-export-components
export const InboxNotificationsContext = createContext<InboxNotificationsValue | null>(null)

export function InboxNotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { notify } = useToast()
  const [unreadCount, setUnreadCount] = useState(0)
  const [revision, setRevision] = useState(0)
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted',
  )

  useEffect(() => {
    if (!user) return
    let active = true
    let refreshSequence = 0
    const refreshUnread = async () => {
      const sequence = ++refreshSequence
      try {
        const rows = await getMyConversations()
        if (active && sequence === refreshSequence) setUnreadCount(rows.reduce((sum, row) => sum + row.unreadCount, 0))
      } catch { /* Keep the last known unread badge if a transient refresh fails. */ }
    }
    void refreshUnread()
    const channel = subscribeToInboxMessages((message, event) => {
      if (message.sender_id === user.id) return
      setRevision((current) => current + 1)
      void refreshUnread()
      if (event !== 'INSERT') return
      const title = 'New ShareHub message'
      const body = 'You have a new message about a ShareHub item.'
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          const notice = new Notification(title, { body, tag: `sharehub-message-${message.id}`, icon: '/assets/sharehub-app-icon-192.png' })
          notice.onclick = () => { window.focus(); window.location.assign(`/inbox/${message.conversation_id}`); notice.close() }
        } catch { notify(body, 'success') }
      } else {
        notify(body, 'success')
      }
    })
    return () => { active = false; void getSupabaseClient().removeChannel(channel) }
  }, [notify, user])

  const enableNotifications = useCallback(async () => {
    if (typeof Notification === 'undefined') return false
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
    const enabled = permission === 'granted'
    setNotificationsEnabled(enabled)
    return enabled
  }, [])

  const value = useMemo(() => ({
    unreadCount: user ? unreadCount : 0,
    revision,
    notificationsEnabled: Boolean(user) && notificationsEnabled,
    enableNotifications,
  }), [enableNotifications, notificationsEnabled, revision, unreadCount, user])
  return <InboxNotificationsContext.Provider value={value}>{children}</InboxNotificationsContext.Provider>
}

