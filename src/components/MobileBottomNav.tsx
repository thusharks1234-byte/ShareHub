import { Compass, Home, Inbox, PlusCircle, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useInboxNotifications } from '../auth/useInboxNotifications'

export function MobileBottomNav() {
  const location = useLocation()
  const { user } = useAuth()
  const { unreadCount } = useInboxNotifications()
  const adminPage = location.pathname.startsWith('/admin')
  const isHome = location.pathname === '/' && !location.hash
  const isExplore = location.pathname === '/' && location.hash === '#listings'
  const authPage = ['/login', '/register', '/forgot-password', '/reset-password', '/auth/callback'].includes(location.pathname)

  if (authPage || adminPage || !user) return null

  return (
    <nav aria-label="Mobile bottom navigation" className="mobile-bottom-nav md:hidden">
      <Link aria-current={isHome ? 'page' : undefined} className={`mobile-bottom-nav__item${isHome ? ' mobile-bottom-nav__item--active' : ''}`} to="/"><Home aria-hidden="true" size={19} /><span>Home</span></Link>
      <Link aria-current={isExplore ? 'page' : undefined} className={`mobile-bottom-nav__item${isExplore ? ' mobile-bottom-nav__item--active' : ''}`} to="/#listings"><Compass aria-hidden="true" size={19} /><span>Explore</span></Link>
      <Link className="mobile-bottom-nav__item" to={user ? '/listings/new' : '/login'}><PlusCircle aria-hidden="true" size={19} /><span>List Item</span></Link>
      <Link aria-label={unreadCount ? `Inbox, ${unreadCount} unread messages` : 'Inbox'} aria-current={location.pathname.startsWith('/inbox') ? 'page' : undefined} className={`mobile-bottom-nav__item${location.pathname.startsWith('/inbox') ? ' mobile-bottom-nav__item--active' : ''}${unreadCount ? ' mobile-bottom-nav__item--unread' : ''}`} to={user ? '/inbox' : '/login'}><span className="mobile-bottom-nav__icon"><Inbox aria-hidden="true" size={19} />{unreadCount ? <i className="inbox-unread-dot" aria-hidden="true" /> : null}</span><span>Inbox</span>{unreadCount ? <span className="mobile-bottom-nav__badge">{unreadCount > 99 ? '99+' : unreadCount}</span> : null}</Link>
      <Link aria-current={location.pathname === '/profile' ? 'page' : undefined} className={`mobile-bottom-nav__item${location.pathname === '/profile' ? ' mobile-bottom-nav__item--active' : ''}`} to={user ? '/profile' : '/login'}><UserRound aria-hidden="true" size={19} /><span>Profile</span></Link>
    </nav>
  )
}
