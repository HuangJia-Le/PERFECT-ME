import { doc, getDoc, serverTimestamp, setDoc, increment } from 'firebase/firestore'
import { getDb } from '../firebase/firestoreService'
import type { MeScores, MeScoreKey } from '../../models/meScore'
import { defaultScores } from '../../models/meScore'

function ref(uid: string) {
  return doc(getDb(), `users/${uid}/scores/main`)
}

export async function getMeScores(uid: string): Promise<MeScores> {
  const snap = await getDoc(ref(uid))
  if (!snap.exists()) return { ...defaultScores }
  const data = snap.data() as Partial<MeScores>
  return {
    cooking: Number(data.cooking || 0),
    fitness: Number(data.fitness || 0),
    social: Number(data.social || 0),
    learning: Number(data.learning || 0),
    innovation: Number(data.innovation || 0),
    updatedAt: Number(data.updatedAt || 0),
  }
}

export async function addMeScore(uid: string, key: MeScoreKey, delta: number) {
  const now = Date.now()
  await setDoc(
    ref(uid),
    {
      [key]: increment(delta),
      updatedAt: now,
      _serverUpdatedAt: serverTimestamp(),
    } as any,
    { merge: true },
  )
}
