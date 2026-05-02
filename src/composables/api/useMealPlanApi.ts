import { computed } from 'vue'
import { useUserStore } from '../../stores/userStore'
import { listMealPlanItems, removeMealPlanItem, upsertMealPlanItem } from '../../services/repositories/mealPlanRepo'
import type { MealSlot } from '../../models/mealPlan'

export function useMealPlanApi() {
  const userStore = useUserStore()
  const uid = computed(() => userStore.uid)

  async function list(rangeStart: string, rangeEnd: string) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    return listMealPlanItems(uid.value, rangeStart, rangeEnd)
  }

  async function add(date: string, slot: MealSlot, recipeId: string) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    return upsertMealPlanItem(uid.value, { date, slot, recipeId })
  }

  async function remove(id: string) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    await removeMealPlanItem(uid.value, id)
  }

  return { list, add, remove }
}
