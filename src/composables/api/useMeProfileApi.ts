import { computed } from 'vue'
import { useUserStore } from '../../stores/userStore'
import { setAuthProfile } from '../../services/firebase/authService'
import { uploadAvatarImage } from '../../services/firebase/storageService'

export function useMeProfileApi() {
  const userStore = useUserStore()
  const uid = computed(() => userStore.uid)

  async function update(params: { displayName?: string; photoLocalPathOrDataUrl?: string }) {
    if (!uid.value) throw new Error('NOT_AUTHED')
    let photoURL: string | undefined
    if (params.photoLocalPathOrDataUrl) {
      photoURL = await uploadAvatarImage(uid.value, params.photoLocalPathOrDataUrl)
    }
    const avatarKey = `ME_AVATAR_URL_${uid.value}`
    if (photoURL && photoURL.startsWith('data:')) {
      try {
        uni.setStorageSync(avatarKey, photoURL)
      } catch {
      }
      photoURL = undefined
    }
    const u = await setAuthProfile({ displayName: params.displayName, photoURL })
    userStore.setUser(u)
    return u
  }

  return { update }
}
