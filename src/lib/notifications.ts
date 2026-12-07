// Notifikasi Ruang Tim: izin browser, bunyi, getar, badge aplikasi,
// dan notifikasi sistem selama aplikasi/tab masih terbuka (termasuk
// tab latar belakang). Push saat aplikasi tertutup total membutuhkan
// FCM + server pengirim, jadi tidak dipasang di sini.

export type NotificationPermissionState = NotificationPermission | 'unsupported'

export function notificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!('Notification' in window)) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

let audioContext: AudioContext | null = null

// Browser hanya mengizinkan bunyi setelah pengguna berinteraksi dengan
// halaman; panggil ini pada ketukan/klik pertama agar bunyi siap.
export function unlockNotificationSound() {
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    if (!audioContext) audioContext = new Ctor()
    if (audioContext.state === 'suspended') void audioContext.resume()
  } catch {
    // Bunyi bersifat pelengkap; abaikan bila browser menolak.
  }
}

export function playNotificationSound() {
  try {
    unlockNotificationSound()
    if (!audioContext || audioContext.state !== 'running') return
    const start = audioContext.currentTime
    ;[880, 1174.66].forEach((frequency, index) => {
      if (!audioContext) return
      const oscillator = audioContext.createOscillator()
      const gain = audioContext.createGain()
      const at = start + index * 0.16
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.22, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.34)
      oscillator.connect(gain).connect(audioContext.destination)
      oscillator.start(at)
      oscillator.stop(at + 0.36)
    })
  } catch {
    // Abaikan: notifikasi visual/getar tetap jalan.
  }
}

export function vibrateDevice() {
  try {
    if ('vibrate' in navigator) navigator.vibrate([220, 110, 220])
  } catch {
    // Perangkat tidak mendukung getar.
  }
}

export function setAppBadgeCount(count: number) {
  try {
    const nav = navigator as Navigator & {
      setAppBadge?: (contents?: number) => Promise<void>
      clearAppBadge?: () => Promise<void>
    }
    if (count > 0) void nav.setAppBadge?.(count)
    else void nav.clearAppBadge?.()
  } catch {
    // Badge ikon aplikasi tidak didukung di browser ini.
  }
}

// renotify/vibrate didukung browser (khususnya Android/Chrome) tetapi
// belum ada di tipe NotificationOptions bawaan TypeScript.
type ExtendedNotificationOptions = NotificationOptions & {
  renotify?: boolean
  vibrate?: number[]
}

interface ShowOptions {
  title: string
  body: string
  tag: string
  url: string
  onClick?: () => void
}

// Tampilkan notifikasi sistem. Di Android, konstruktor Notification
// tidak boleh dipakai; wajib lewat service worker registration.
export async function showBrowserNotification({ title, body, tag, url, onClick }: ShowOptions) {
  if (notificationPermission() !== 'granted') return
  const icon = `${import.meta.env.BASE_URL}favicon.svg`
  const options: ExtendedNotificationOptions = {
    body,
    tag,
    icon,
    badge: icon,
    renotify: true,
    vibrate: [220, 110, 220],
    data: { url },
  }
  try {
    if ('serviceWorker' in navigator) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>(resolve => window.setTimeout(() => resolve(null), 1500)),
      ])
      if (registration) {
        await registration.showNotification(title, options)
        return
      }
    }
    const notification = new Notification(title, options)
    notification.onclick = () => {
      window.focus()
      onClick?.()
      notification.close()
    }
  } catch {
    // Notifikasi sistem gagal; bunyi/getar/badge di aplikasi tetap jalan.
  }
}
