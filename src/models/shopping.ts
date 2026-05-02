export type ShoppingListItem = {
  key: string
  name: string
  amount?: number
  unit?: string
  group?: string
  checked: boolean
  sourceRecipeIds: string[]
  note?: string
}

export type ShoppingList = {
  id: string
  rangeStart: string
  rangeEnd: string
  items: ShoppingListItem[]
  updatedAt: number
}

