import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { getDb } from '../firebase/firestoreService'
import type { ShoppingList, ShoppingListItem } from '../../models/shopping'

function docRef(uid: string, listId: string) {
  return doc(getDb(), `users/${uid}/shoppingLists/${listId}`)
}

export async function getShoppingList(uid: string, listId: string): Promise<ShoppingList | null> {
  const snap = await getDoc(docRef(uid, listId))
  if (!snap.exists()) return null
  return { id: snap.id, ...(snap.data() as Omit<ShoppingList, 'id'>) }
}

export async function saveShoppingList(uid: string, list: ShoppingList) {
  const ref = docRef(uid, list.id)
  await setDoc(ref, { ...list, updatedAt: Date.now(), _serverUpdatedAt: serverTimestamp() })
}

export async function updateShoppingItems(uid: string, listId: string, items: ShoppingListItem[]) {
  const ref = docRef(uid, listId)
  await updateDoc(ref, { items, updatedAt: Date.now(), _serverUpdatedAt: serverTimestamp() })
}

