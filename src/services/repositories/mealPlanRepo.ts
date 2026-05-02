import { collection, deleteDoc, doc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { getDb } from '../firebase/firestoreService'
import type { MealPlanItem, MealSlot } from '../../models/mealPlan'

function col(uid: string) {
  return collection(getDb(), `users/${uid}/mealPlanItems`)
}

export async function listMealPlanItems(uid: string, rangeStart: string, rangeEnd: string) {
  const q = query(col(uid), where('date', '>=', rangeStart), where('date', '<=', rangeEnd))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MealPlanItem, 'id'>) }))
}

export async function upsertMealPlanItem(uid: string, item: { date: string; slot: MealSlot; recipeId: string }) {
  const id = `${item.date}_${item.slot}_${item.recipeId}`
  const ref = doc(getDb(), `users/${uid}/mealPlanItems/${id}`)
  await setDoc(ref, { ...item, createdAt: Date.now(), _serverCreatedAt: serverTimestamp() })
  return id
}

export async function removeMealPlanItem(uid: string, id: string) {
  await deleteDoc(doc(getDb(), `users/${uid}/mealPlanItems/${id}`))
}

