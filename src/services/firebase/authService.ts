import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { getFirebaseApp } from './app'

export function getFirebaseAuth() {
  return getAuth(getFirebaseApp())
}

export function listenAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(getFirebaseAuth(), callback)
}

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(getFirebaseAuth(), email, password)
  return cred.user
}

export async function registerWithEmail(email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password)
  return cred.user
}

export async function logout() {
  await signOut(getFirebaseAuth())
}

export async function setAuthProfile(params: { displayName?: string; photoURL?: string }) {
  const u = getFirebaseAuth().currentUser
  if (!u) throw new Error('NOT_AUTHED')
  await updateProfile(u, params)
  return u
}
