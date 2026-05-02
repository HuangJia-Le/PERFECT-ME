import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { getDb } from '../firebase/firestoreService'
import type { Recipe, RecipeDraft } from '../../models/recipe'
import { stripUndefined } from '../../utils/stripUndefined'

const recipesCol = () => collection(getDb(), 'recipes')

export async function getRecipe(recipeId: string): Promise<Recipe | null> {
  const ref = doc(getDb(), 'recipes', recipeId)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return { id: snap.id, ...(snap.data() as Omit<Recipe, 'id'>) }
}

export async function listRecipes(params: {
  categoryId?: string
  visibility?: 'public' | 'private'
  createdBy?: string
  max?: number
}): Promise<Recipe[]> {
  const max = params.max ?? 50
  const filters = [] as any[]
  if (params.categoryId && params.categoryId !== 'all') filters.push(where('categoryId', '==', params.categoryId))
  if (params.visibility) filters.push(where('visibility', '==', params.visibility))
  if (params.createdBy) filters.push(where('createdBy', '==', params.createdBy))

  try {
    const q = query(recipesCol(), ...filters, orderBy('updatedAt', 'desc'), limit(max))
    const snap = await getDocs(q)
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Recipe, 'id'>) }))
  } catch (e: any) {
    const code = String(e?.code || '')
    const msg = String(e?.message || '')
    const requiresIndex = code === 'failed-precondition' && msg.includes('requires an index')
    if (!requiresIndex) throw e

    const q2 = query(recipesCol(), orderBy('updatedAt', 'desc'), limit(max))
    const snap2 = await getDocs(q2)
    const all = snap2.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Recipe, 'id'>) }))
    return all.filter((r) => {
      if (params.categoryId && params.categoryId !== 'all' && r.categoryId !== params.categoryId) return false
      if (params.visibility && r.visibility !== params.visibility) return false
      if (params.createdBy && r.createdBy !== params.createdBy) return false
      return true
    })
  }
}

export async function createRecipe(uid: string, draft: RecipeDraft): Promise<string> {
  const now = Date.now()
  const clean = stripUndefined(draft)
  const docRef = await addDoc(recipesCol(), {
    ...clean,
    createdBy: uid,
    createdAt: now,
    updatedAt: now,
    _serverCreatedAt: serverTimestamp(),
    _serverUpdatedAt: serverTimestamp(),
  })
  return docRef.id
}

export async function updateRecipe(recipeId: string, patch: Partial<RecipeDraft>) {
  const ref = doc(getDb(), 'recipes', recipeId)
  const now = Date.now()
  const clean = stripUndefined(patch)
  await updateDoc(ref, {
    ...clean,
    updatedAt: now,
    _serverUpdatedAt: serverTimestamp(),
  })
}

export async function removeRecipe(recipeId: string) {
  const ref = doc(getDb(), 'recipes', recipeId)
  await deleteDoc(ref)
}
