export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type MealPlanItem = {
  id: string
  date: string
  slot: MealSlot
  recipeId: string
  servings?: number
  createdAt: number
}

