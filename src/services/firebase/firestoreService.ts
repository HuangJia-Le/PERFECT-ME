import { getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore'
import { getFirebaseApp } from './app'

let _db: Firestore | null = null

export function getDb() {
  if (_db) return _db
  const app = getFirebaseApp()
  try {
    _db = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
      useFetchStreams: false,
    })
  } catch {
    _db = getFirestore(app)
  }
  return _db
}
