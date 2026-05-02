export type RecipeIngredient = {
  name: string
  amount?: number
  unit?: string
  group?: string
}

export type RecipeStep = {
  order: number
  text: string
}

export type RecipeVisibility = 'public' | 'private'

export type Recipe = {
  id: string
  title: string
  coverUrl?: string
  categoryId: string
  ingredients: RecipeIngredient[]
  steps: RecipeStep[]
  createdBy: string
  visibility: RecipeVisibility
  keywords: string[]
  createdAt: number
  updatedAt: number
}

export type RecipeDraft = Omit<Recipe, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'> & {
  coverUrl?: string
}

