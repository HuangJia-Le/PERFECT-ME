import { computed } from 'vue'
import { setFavorite } from '../../services/repositories/favoriteRepo'
import { useUserStore } from '../../stores/userStore'

export function useFavoriteApi() {
  const userStore = useUserStore()
  const uid = computed(() => userStore.uid)
  const favoriteSet = computed(() => userStore.favoriteSet)

  async function toggle(recipeId: string) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    const next = !favoriteSet.value.has(recipeId)
    await setFavorite(uid.value, recipeId, next)
    const ids = next
      ? Array.from(new Set([...userStore.favoriteIds, recipeId]))
      : userStore.favoriteIds.filter((id) => id !== recipeId)
    userStore.setFavorites(ids)
    return next
  }

  function isFav(recipeId: string) {
    return favoriteSet.value.has(recipeId)
  }

  return { toggle, isFav }
}
