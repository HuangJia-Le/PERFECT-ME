import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { getDb } from '../firebase/firestoreService'

function favDoc(uid: string, recipeId: string) {
  return doc(getDb(), `users/${uid}/favorites/${recipeId}`)
}

export async function isFavorite(uid: string, recipeId: string) {
  const snap = await getDoc(favDoc(uid, recipeId))
  return snap.exists()
}

export async function setFavorite(uid: string, recipeId: string, value: boolean) {
  const ref = favDoc(uid, recipeId)
  if (!value) {
    await deleteDoc(ref)
    return
  }
  await setDoc(ref, { recipeId, createdAt: Date.now(), _serverCreatedAt: serverTimestamp() })
}

export async function listFavorites(uid: string) {
  const col = collection(getDb(), `users/${uid}/favorites`)
  const snap = await getDocs(col)
  return snap.docs.map((d) => d.id)
}

