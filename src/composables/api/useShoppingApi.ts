import { computed } from 'vue'
import type { Recipe } from '../../models/recipe'
import type { ShoppingList, ShoppingListItem } from '../../models/shopping'
import { formatDateYMD, startOfWeekMonday, addDays } from '../../utils/time'
import { getShoppingList, saveShoppingList, updateShoppingItems } from '../../services/repositories/shoppingRepo'
import { useUserStore } from '../../stores/userStore'

export function useShoppingApi() {
  const userStore = useUserStore()
  const uid = computed(() => userStore.uid)

  function weekId(date: Date) {
    const start = startOfWeekMonday(date)
    return formatDateYMD(start)
  }

  function weekRange(date: Date) {
    const start = startOfWeekMonday(date)
    const end = addDays(start, 6)
    return { start: formatDateYMD(start), end: formatDateYMD(end) }
  }

  function mergeIngredients(recipes: Recipe[]): ShoppingListItem[] {
    const map = new Map<string, ShoppingListItem>()
    for (const r of recipes) {
      for (const ing of r.ingredients) {
        const name = ing.name.trim()
        if (!name) continue
        const unit = ing.unit?.trim() || ''
        const group = ing.group?.trim() || '其他'
        const key = `${name}__${unit}__${group}`

        const prev = map.get(key)
        const amount = typeof ing.amount === 'number' ? ing.amount : undefined
        if (!prev) {
          map.set(key, {
            key,
            name,
            unit: unit || undefined,
            group,
            amount,
            checked: false,
            sourceRecipeIds: [r.id],
          })
        } else {
          const nextAmount =
            typeof amount === 'number' && typeof prev.amount === 'number' ? prev.amount + amount : prev.amount ?? amount
          map.set(key, {
            ...prev,
            amount: nextAmount,
            sourceRecipeIds: Array.from(new Set([...prev.sourceRecipeIds, r.id])),
          })
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => (a.group || '').localeCompare(b.group || ''))
  }

  async function getWeekList(date: Date) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    return getShoppingList(uid.value, weekId(date))
  }

  async function generateWeekList(date: Date, recipes: Recipe[]) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    const id = weekId(date)
    const range = weekRange(date)
    const items = mergeIngredients(recipes)
    const list: ShoppingList = { id, rangeStart: range.start, rangeEnd: range.end, items, updatedAt: Date.now() }
    await saveShoppingList(uid.value, list)
    return list
  }

  async function updateItems(listId: string, items: ShoppingListItem[]) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    await updateShoppingItems(uid.value, listId, items)
  }

  return { mergeIngredients, getWeekList, generateWeekList, updateItems }
}
