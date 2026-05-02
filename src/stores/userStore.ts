import { defineStore } from 'pinia'
import type { User } from 'firebase/auth'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null as User | null,
    favoriteIds: [] as string[],
  }),
  getters: {
    uid: (s) => s.user?.uid ?? null,
    isAuthed: (s) => Boolean(s.user),
    favoriteSet: (s) => new Set(s.favoriteIds),
  },
  actions: {
    setUser(user: User | null) {
      this.user = user
    },
    setFavorites(ids: string[]) {
      this.favoriteIds = ids
    },
  },
})

