import { Download, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../auth/useAuth'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

interface NavigatorWithInstall extends Navigator {
  install?: () => Promise<unknown>
}

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true)
}

function supportsDirectInstall() {
  return typeof (navigator as NavigatorWithInstall).install === 'function'
}

export function PwaInstallPrompt() {
  const { loading, user } = useAuth()
  const userId = user?.id
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)
  const [installError, setInstallError] = useState(false)

  useEffect(() => {
    if (loading || userId || isInstalled()) return

    let initialPromptTimer = 0
    const showPrompt = () => {
      window.clearTimeout(initialPromptTimer)
      setVisible(true)
    }
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as InstallPromptEvent)
      setInstallError(false)
      showPrompt()
    }
    const handleAppInstalled = () => {
      setVisible(false)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    // Only show an install action when the browser has a native install API.
    // A manual-instructions fallback looks like a broken install button and
    // cannot install the app from inside the page.
    if (supportsDirectInstall()) initialPromptTimer = window.setTimeout(showPrompt, 900)

    return () => {
      window.clearTimeout(initialPromptTimer)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [loading, userId])

  async function handleInstall() {
    try {
      const install = (navigator as NavigatorWithInstall).install
      if (install) {
        await install.call(navigator)
        setVisible(false)
        return
      }

      if (!installEvent) return
      await installEvent.prompt()
      const choice = await installEvent.userChoice
      setInstallEvent(null)
      if (choice.outcome === 'accepted') setVisible(false)
    } catch {
      setInstallEvent(null)
      setInstallError(true)
      // The newer install API can be retried. A beforeinstallprompt event is
      // one-shot, so hide that prompt if the browser rejects it.
      if (!supportsDirectInstall()) setVisible(false)
    }
  }

  if (loading || userId || isInstalled() || !visible || (!installEvent && !supportsDirectInstall())) return null

  return (
    <aside aria-label="Install ShareHub" aria-live="polite" className="pwa-install-prompt" role="status">
      <span aria-hidden="true" className="pwa-install-prompt__icon"><Download size={18} /></span>
      <div className="pwa-install-prompt__copy">
        <strong>Get the ShareHub app</strong>
        <p>{installError
          ? 'Your browser could not start installation. You can try again on your next visit.'
          : 'Install ShareHub for a full-screen, app-like experience.'}</p>
      </div>
      <button className="pwa-install-prompt__action" onClick={() => void handleInstall()} type="button">
        Install app
      </button>
      <button aria-label="Dismiss install prompt" className="pwa-install-prompt__dismiss" onClick={() => setVisible(false)} type="button">
        <X aria-hidden="true" size={17} />
      </button>
    </aside>
  )
}
