import { computed } from 'vue'
import { useUserStore } from '../../stores/userStore'
import type { Recipe, RecipeDraft } from '../../models/recipe'
import { buildKeywords } from '../../utils/text'
import { createRecipe, getRecipe, listRecipes, removeRecipe, updateRecipe } from '../../services/repositories/recipeRepo'
import { uploadCoverImage } from '../../services/firebase/storageService'

export function useRecipeApi() {
  const userStore = useUserStore()
  const uid = computed(() => userStore.uid)

  async function list(params: { categoryId?: string; max?: number }) {
    return listRecipes({ categoryId: params.categoryId, visibility: 'public', max: params.max })
  }

  async function byId(recipeId: string) {
    return getRecipe(recipeId)
  }

  async function create(draft: Omit<RecipeDraft, 'keywords'>, coverLocalPathOrDataUrl?: string) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    let coverUrl: string | undefined
    if (coverLocalPathOrDataUrl) {
      try {
        coverUrl = await uploadCoverImage(uid.value, coverLocalPathOrDataUrl)
      } catch (e: any) {
        const err: any = e || new Error('UPLOAD_FAILED')
        err.stage = 'cover'
        throw err
      }
    }
    const keywords = buildKeywords(draft.title, draft.ingredients.map((i) => i.name))
    try {
      return await createRecipe(uid.value, { ...draft, coverUrl, keywords })
    } catch (e: any) {
      const err: any = e || new Error('CREATE_FAILED')
      err.stage = 'firestore'
      throw err
    }
  }

  async function update(recipeId: string, patch: Partial<Omit<RecipeDraft, 'keywords'>>, coverLocalPathOrDataUrl?: string) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    let coverUrl: string | undefined
    if (coverLocalPathOrDataUrl) {
      try {
        coverUrl = await uploadCoverImage(uid.value, coverLocalPathOrDataUrl)
      } catch (e: any) {
        const err: any = e || new Error('UPLOAD_FAILED')
        err.stage = 'cover'
        throw err
      }
    }

    const merged = { ...patch } as any
    if (coverUrl) merged.coverUrl = coverUrl
    if (patch.title || patch.ingredients) {
      const base = await getRecipe(recipeId)
      if (!base) throw new Error('NOT_FOUND')
      const title = patch.title ?? base.title
      const ingredients = (patch.ingredients ?? base.ingredients).map((i: any) => i.name)
      merged.keywords = buildKeywords(title, ingredients)
    }

    try {
      await updateRecipe(recipeId, merged)
    } catch (e: any) {
      const err: any = e || new Error('UPDATE_FAILED')
      err.stage = 'firestore'
      throw err
    }
  }

  async function remove(recipeId: string) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    await removeRecipe(recipeId)
  }

  function matchLocal(recipe: Recipe, keyword: string) {
    const k = keyword.trim().toLowerCase()
    if (!k) return true
    return recipe.title.toLowerCase().includes(k) || recipe.ingredients.some((i) => i.name.toLowerCase().includes(k))
  }

  return { list, byId, create, update, remove, matchLocal }
}
