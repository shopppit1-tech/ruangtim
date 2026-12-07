import {
  GoogleAuthProvider,
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithRedirect,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import { firebaseAuth } from '../../lib/firebase'

export function observeAuth(callback: (user: User | null) => void, onError: (error: Error) => void) {
  if (!firebaseAuth) return () => undefined
  return onAuthStateChanged(firebaseAuth, callback, onError)
}

export async function signInWithGoogle() {
  if (!firebaseAuth) throw new Error('Konfigurasi Firebase Web belum lengkap. Isi VITE_FIREBASE_API_KEY dan VITE_FIREBASE_APP_ID terlebih dahulu.')
  await setPersistence(firebaseAuth, browserLocalPersistence)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    return await signInWithPopup(firebaseAuth, provider)
  } catch (error) {
    const code = (error as { code?: string })?.code
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(firebaseAuth, provider)
      return null
    }
    throw error
  }
}

export async function signOutGoogle() {
  if (!firebaseAuth) return
  await signOut(firebaseAuth)
}

export function firebaseAuthErrorMessage(error: unknown) {
  const code = (error as { code?: string })?.code
  if (code === 'auth/unauthorized-domain') return 'Domain web ini belum diizinkan. Tambahkan domain Preview atau situs Anda ke Firebase Console → Authentication → Settings → Authorized domains.'
  if (code === 'auth/popup-blocked') return 'Browser memblokir pop-up Google. Izinkan pop-up untuk situs ini lalu coba lagi.'
  if (code === 'auth/operation-not-supported-in-this-environment') return 'Browser tidak mendukung pop-up login; aplikasi akan mengalihkan ke halaman Google.'
  if (code === 'auth/popup-closed-by-user') return 'Jendela login ditutup sebelum selesai.'
  if (code === 'auth/operation-not-allowed') return 'Provider Google belum diaktifkan di Firebase Console → Authentication → Sign-in method.'
  if (code === 'auth/cancelled-popup-request') return 'Permintaan login sebelumnya masih terbuka.'
  return error instanceof Error ? error.message : 'Login Google gagal. Periksa konfigurasi Firebase lalu coba lagi.'
}

export type AuthUser = User
