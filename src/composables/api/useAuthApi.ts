import { ref } from 'vue'
import { listenAuth, loginWithEmail, logout, registerWithEmail } from '../../services/firebase/authService'
import { useUserStore } from '../../stores/userStore'
import { listFavorites } from '../../services/repositories/favoriteRepo'

const started = ref(false)

export function useAuthApi() {
  const userStore = useUserStore()

  async function initAuthListener() {
    if (started.value) return
    started.value = true
    listenAuth(async (user) => {
      userStore.setUser(user)
      if (!user) {
        userStore.setFavorites([])
        return
      }
      const favs = await listFavorites(user.uid)
      userStore.setFavorites(favs)
    })
  }

  async function login(email: string, password: string) {
    const u = await loginWithEmail(email, password)
    userStore.setUser(u)
    const favs = await listFavorites(u.uid)
    userStore.setFavorites(favs)
    return u
  }

  async function register(email: string, password: string) {
    const u = await registerWithEmail(email, password)
    userStore.setUser(u)
    userStore.setFavorites([])
    return u
  }

  async function signOut() {
    await logout()
    userStore.setUser(null)
    userStore.setFavorites([])
  }

  return { initAuthListener, login, register, signOut }
}
