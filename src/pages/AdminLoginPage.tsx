import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { AuthField } from '../components/auth/AuthField'
import { AuthShell } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { isValidEmail, normalizeEmail } from '../auth/validation'
import { signInWithEmail, getAuthErrorMessage } from '../services/auth.service'
import { isShareHubAdmin } from '../services/admin.service'
import { getSupabaseClient, setRememberMe } from '../lib/supabase/client'

export function AdminLoginPage() {
  const { loading, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [adminStatus, setAdminStatus] = useState<'admin' | 'not-admin' | 'error' | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (!user) return () => { active = false }
    isShareHubAdmin()
      .then((allowed) => { if (active) setAdminStatus(allowed ? 'admin' : 'not-admin') })
      .catch(() => { if (active) { setAdminStatus('error'); setError('Admin access is not configured yet. Apply the admin migration in Supabase, then try again.') } })
    return () => { active = false }
  }, [navigate, user])

  if (loading || (user && adminStatus === null)) return <AuthShell description="Verifying your administrator account." title="Checking access"><p className="auth-loading">Please wait…</p></AuthShell>
  if (adminStatus === 'admin') return <Navigate replace to="/admin" />

  async function switchAccount() {
    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut()
      if (signOutError) throw signOutError
      setAdminStatus(null)
      setError('')
    } catch {
      setError('Could not sign out this account. Please try again.')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const normalized = normalizeEmail(email)
    if (!isValidEmail(normalized) || !password) { setError('Enter a valid email address and password.'); return }
    setSubmitting(true)
    try {
      setRememberMe(true)
      await signInWithEmail(normalized, password)
      const allowed = await isShareHubAdmin()
      if (!allowed) {
        setAdminStatus('not-admin')
        setError('This account is not authorized for ShareHub administration.')
        setPassword('')
        return
      }
      setAdminStatus('admin')
      setPassword('')
      navigate('/admin', { replace: true })
    } catch (cause) {
      setError(getAuthErrorMessage(cause))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell description="Sign in with the administrator account to manage ShareHub listings and categories." eyebrow="Administrator access" title="ShareHub Admin">
      <form className="auth-form" onSubmit={submit} noValidate>
        {error ? <div className="auth-alert auth-alert--error" role="alert">{error}</div> : null}
        {user && adminStatus === 'not-admin' ? <div className="auth-alert auth-alert--error" role="alert">This signed-in account is not authorized for administration. Sign out to use the administrator account.</div> : null}
        <AuthField autoComplete="username" id="admin-email" label="Administrator email" name="email" onChange={(event) => setEmail(event.currentTarget.value)} required type="email" value={email} />
        <AuthField autoComplete="current-password" id="admin-password" label="Password" name="password" onChange={(event) => setPassword(event.currentTarget.value)} passwordToggle required value={password} />
        <Button className="auth-submit" disabled={submitting} type="submit">{submitting ? 'Verifying…' : 'Sign in to admin'}</Button>
        {user && adminStatus === 'not-admin' ? <Button className="auth-submit" disabled={submitting} onClick={() => void switchAccount()} type="button" variant="secondary">Sign out and switch account</Button> : null}
      </form>
    </AuthShell>
  )
}
