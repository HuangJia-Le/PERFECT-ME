import { computed } from 'vue'
import { useUserStore } from '../../stores/userStore'
import type { MeScoreKey } from '../../models/meScore'
import { addMeScore, getMeScores } from '../../services/repositories/meScoreRepo'

export function useMeScoreApi() {
  const userStore = useUserStore()
  const uid = computed(() => userStore.uid)

  async function get() {
    if (!uid.value) throw new Error('NOT_AUTHED')
    return getMeScores(uid.value)
  }

  async function add(key: MeScoreKey, delta: number) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    await addMeScore(uid.value, key, delta)
  }

  return { get, add }
}
