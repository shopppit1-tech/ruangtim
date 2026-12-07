import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gen-lang-client-0671663296'
export const firestoreDatabaseId = import.meta.env.VITE_FIRESTORE_DATABASE_ID || 'ai-studio-android-timkerja-6d412130-4133-44d1-b8fb-972596244da9'

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim()
const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim()
const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || `${projectId}.firebaseapp.com`

export const firebaseConfigReady = Boolean(apiKey && appId)
let app: FirebaseApp | null = null

if (firebaseConfigReady) {
  const config = { apiKey, appId, authDomain, projectId }
  app = getApps().length ? getApp() : initializeApp(config)
}

export const firebaseApp = app
export const firebaseAuth = app ? getAuth(app) : null
export const firestore = app ? getFirestore(app, firestoreDatabaseId) : null
