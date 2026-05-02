import { collection, getDocs, orderBy, query } from 'firebase/firestore'
import { getDb } from '../firebase/firestoreService'
import type { Category } from '../../models/category'

export async function listCategories(): Promise<Category[]> {
  const q = query(collection(getDb(), 'categories'), orderBy('order', 'asc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
}

