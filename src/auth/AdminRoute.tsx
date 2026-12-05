import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { StateMessage } from '../components/ui/StateMessage'
import { isShareHubAdmin } from '../services/admin.service'
import { useAuth } from './useAuth'

export function AdminRoute() {
  const { loading: authLoading, user } = useAuth()
  const [state, setState] = useState<'checking' | 'allowed' | 'denied' | 'error'>('checking')

  useEffect(() => {
    let active = true
    if (authLoading || !user) return () => { active = false }
    isShareHubAdmin()
      .then((allowed) => { if (active) setState(allowed ? 'allowed' : 'denied') })
      .catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [authLoading, user])

  if (authLoading || state === 'checking') {
    return <div className="route-loading"><StateMessage kind="loading" message="Checking your administrator access with ShareHub." title="Verifying administrator access" /></div>
  }
  if (!user || state === 'denied') return <Navigate replace to="/admin/login" />
  if (state === 'error') {
    return <div className="route-loading"><StateMessage kind="error" message="The admin authorization check failed. Apply the ShareHub admin migration, then try again." title="Administrator access is unavailable" /></div>
  }
  return <Outlet />
}
