import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> }

export function PwaInstallButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [showHelp, setShowHelp] = useState(false)
  const [installed, setInstalled] = useState(false)
  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !('standalone' in navigator && (navigator as Navigator & { standalone?: boolean }).standalone)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
    setInstalled(standalone)
    const onPrompt = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent) }
    const onInstalled = () => { setInstalled(true); setInstallPrompt(null); setShowHelp(false) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled) }
  }, [])

  if (installed) return null
  if (!installPrompt && !isIos) return null
  const install = async () => {
    if (isIos) { setShowHelp(value => !value); return }
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setInstallPrompt(null)
  }
  return <span className="pwa-control"><button className="pwa-install-button" onClick={() => void install()} title="Pasang Ruang Tim" aria-label="Pasang Ruang Tim"><Download size={15} /><span>Pasang app</span></button>{showHelp && <div className="ios-install-help"><button className="ios-help-close" onClick={() => setShowHelp(false)} aria-label="Tutup"><X size={13} /></button><strong>Pasang di iPhone/iPad</strong><p>Ketuk <Share size={13} /> Bagikan di Safari, lalu pilih <b>Tambahkan ke Layar Utama</b>.</p></div>}</span>
}
