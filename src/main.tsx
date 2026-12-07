/// <reference types="vite-plugin-pwa/client" />
import React from 'react'
import ReactDOM from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { PwaInstallButton } from './components/PwaInstallButton'

// Pastikan anggota tidak terjebak build lama: cek update service worker
// saat aplikasi dibuka, saat tab kembali fokus, dan berkala; muat ulang
// sekali saat service worker baru mengambil alih.
let reloadedForUpdate = false
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadedForUpdate) return
    reloadedForUpdate = true
    window.location.reload()
  })
}
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return
    const checkUpdate = () => { void registration.update().catch(() => undefined) }
    checkUpdate()
    window.setInterval(checkUpdate, 60 * 1000)
    window.addEventListener('focus', checkUpdate)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkUpdate()
    })
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <>
      <App />
      <PwaInstallButton />
    </>
  </React.StrictMode>,
)
