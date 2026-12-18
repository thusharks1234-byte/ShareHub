import { Download, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../auth/useAuth'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true)
}

function manualInstallInstructions() {
  const userAgent = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod/.test(userAgent)) {
    return 'Open the Share menu in your browser and choose “Add to Home Screen”.'
  }
  if (/android/.test(userAgent)) {
    return 'Open Chrome’s menu (⋮) and choose “Install app” or “Add to Home screen”.'
  }
  return 'Choose “Install ShareHub” from your browser’s address bar or menu.'
}

export function PwaInstallPrompt() {
  const { loading, user } = useAuth()
  const userId = user?.id
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)

  useEffect(() => {
    if (loading || userId || isInstalled()) return

    let dismissedTimer = 0
    let initialPromptTimer = 0
    const showPrompt = () => {
      window.clearTimeout(initialPromptTimer)
      setVisible(true)
      window.clearTimeout(dismissedTimer)
      dismissedTimer = window.setTimeout(() => setVisible(false), 5000)
    }
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as InstallPromptEvent)
      setShowInstructions(false)
      showPrompt()
    }
    const handleAppInstalled = () => {
      window.clearTimeout(dismissedTimer)
      setVisible(false)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    initialPromptTimer = window.setTimeout(showPrompt, 900)

    return () => {
      window.clearTimeout(initialPromptTimer)
      window.clearTimeout(dismissedTimer)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [loading, userId])

  async function handleInstall() {
    if (!installEvent) {
      setShowInstructions(true)
      return
    }

    try {
      await installEvent.prompt()
      const choice = await installEvent.userChoice
      setInstallEvent(null)
      if (choice.outcome === 'accepted') setVisible(false)
    } catch {
      setInstallEvent(null)
      setShowInstructions(true)
    }
  }

  if (loading || userId || isInstalled() || !visible) return null

  return (
    <aside aria-label="Install ShareHub" aria-live="polite" className="pwa-install-prompt" role="status">
      <span aria-hidden="true" className="pwa-install-prompt__icon"><Download size={18} /></span>
      <div className="pwa-install-prompt__copy">
        <strong>Get the ShareHub app</strong>
        <p>{showInstructions
          ? manualInstallInstructions()
          : 'Install ShareHub for a full-screen, app-like experience.'}</p>
      </div>
      {!showInstructions ? <button className="pwa-install-prompt__action" onClick={() => void handleInstall()} type="button">
        {installEvent ? 'Install app' : 'How to install'}
      </button> : null}
      <button aria-label="Dismiss install prompt" className="pwa-install-prompt__dismiss" onClick={() => setVisible(false)} type="button">
        <X aria-hidden="true" size={17} />
      </button>
    </aside>
  )
}
