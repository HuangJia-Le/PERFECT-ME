<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '../../stores/userStore'
import MeButton from '../../components/MeButton.vue'
import MeRadarChart from '../../components/MeRadarChart.vue'
import { defaultScores, scoreLabels, type MeScoreKey, type MeScores } from '../../models/meScore'
import { useMeScoreApi } from '../../composables/api/useMeScoreApi'
import { useMeProfileApi } from '../../composables/api/useMeProfileApi'

const userStore = useUserStore()
const scoreApi = useMeScoreApi()
const profileApi = useMeProfileApi()

const loading = ref(false)
const savingProfile = ref(false)
const scores = ref<MeScores>({ ...defaultScores })

const isAuthed = computed(() => userStore.isAuthed)
const email = computed(() => userStore.user?.email || '')
const displayName = computed(() => userStore.user?.displayName || (email.value ? email.value.split('@')[0] : 'ME 用户'))
const avatarLocal = ref('')
const avatarUrl = computed(() => userStore.user?.photoURL || avatarLocal.value || '')

const editingName = ref(false)
const nameDraft = ref('')

const keys: MeScoreKey[] = ['cooking', 'fitness', 'social', 'learning', 'innovation']
const scoreLoadErrorShown = ref(false)

async function loadScores() {
  if (!userStore.uid) return
  loading.value = true
  try {
    scores.value = await scoreApi.get()
  } catch (e: any) {
    const code = String(e?.code || '')
    const msg = String(e?.message || '')
    if (!scoreLoadErrorShown.value) {
      const hint = code
        ? `读取得分失败：${code}`
        : msg && msg !== '[object Object]'
          ? `读取得分失败：${msg}`
          : '读取得分失败'
      uni.showToast({ title: hint, icon: 'none', duration: 1800 })
      scoreLoadErrorShown.value = true
    }
  } finally {
    loading.value = false
  }
}

function goLogin() {
  uni.navigateTo({ url: '/pages/auth/login' })
}

function startEditName() {
  nameDraft.value = displayName.value
  editingName.value = true
}

async function saveName() {
  const v = nameDraft.value.trim()
  if (!v) {
    uni.showToast({ title: '请输入昵称', icon: 'none' })
    return
  }
  savingProfile.value = true
  try {
    await profileApi.update({ displayName: v })
    editingName.value = false
    uni.showToast({ title: '已更新', icon: 'success' })
  } catch {
    uni.showToast({ title: '更新失败', icon: 'none' })
  } finally {
    savingProfile.value = false
  }
}

async function pickAvatar() {
  if (!userStore.uid) {
    goLogin()
    return
  }
  const res = await uni.chooseImage({ count: 1, sizeType: ['compressed'] })
  const path = (res.tempFilePaths && res.tempFilePaths[0]) || ''
  if (!path) return
  savingProfile.value = true
  uni.showLoading({ title: '上传中...' })
  try {
    await profileApi.update({ photoLocalPathOrDataUrl: path })
    try {
      avatarLocal.value = String(uni.getStorageSync(`ME_AVATAR_URL_${userStore.uid}`) || '')
    } catch {
    }
    uni.showToast({ title: '已更新', icon: 'success' })
  } catch (e: any) {
    const code = String(e?.code || '')
    const msg = String(e?.message || '')
    const hint =
      code === 'image-too-large'
        ? '图片太大，建议截图后再上传'
        : code
          ? `上传失败：${code}`
          : msg && msg !== '[object Object]'
            ? `上传失败：${msg}`
            : '上传失败'
    uni.showToast({ title: hint, icon: 'none', duration: 1800 })
  } finally {
    uni.hideLoading()
    savingProfile.value = false
  }
}

async function addScore(key: MeScoreKey) {
  if (!userStore.uid) {
    goLogin()
    return
  }
  let delta = 1
  try {
    const res = await uni.showActionSheet({ itemList: ['+1', '+2', '+5', '+10'] })
    const map = [1, 2, 5, 10]
    delta = map[res.tapIndex] || 1
  } catch (e: any) {
    const msg = String(e?.errMsg || e?.message || e || '')
    if (msg.includes('cancel')) return
    uni.showToast({ title: '请选择加分值', icon: 'none' })
    return
  }

  const copy = (s: string) => s.replaceAll('{delta}', String(delta)).replaceAll('{label}', scoreLabels[key])
  const pool: Record<MeScoreKey, string[]> = {
    cooking: [
      '厨艺 +{delta}：火候和耐心都在变强。',
      '厨艺 +{delta}：为自己做一顿好饭，就是最好的自律。',
      '厨艺 +{delta}：今天的你，比昨天更会照顾自己。',
      '厨艺 +{delta}：每一次下厨，都是一次升级。',
    ],
    fitness: [
      '健身 +{delta}：身体在记住你的坚持。',
      '健身 +{delta}：你在为更强的自己投票。',
      '健身 +{delta}：小步不小，积累就是爆发。',
      '健身 +{delta}：汗水不会辜负你。',
    ],
    social: [
      '社交 +{delta}：温柔表达，也是力量。',
      '社交 +{delta}：连接感在增加，你也在被看见。',
      '社交 +{delta}：每一次真诚沟通，都会带来回响。',
      '社交 +{delta}：你正在把关系经营得更好。',
    ],
    learning: [
      '学习 +{delta}：今天的输入，会在未来开花。',
      '学习 +{delta}：专注一次，就胜过分心很多次。',
      '学习 +{delta}：你在为认知加速度。',
      '学习 +{delta}：积累正在变成底气。',
    ],
    innovation: [
      '创新 +{delta}：敢想敢试，你就在创造可能。',
      '创新 +{delta}：灵感不是等来的，是做出来的。',
      '创新 +{delta}：你的好奇心在发光。',
      '创新 +{delta}：每次尝试，都是新的边界。',
    ],
  }

  const list = pool[key] || []
  const msg = list.length ? copy(list[Math.floor(Math.random() * list.length)]) : `${scoreLabels[key]} +${delta}`

  loading.value = true
  try {
    await scoreApi.add(key, delta)
    scores.value = { ...scores.value, [key]: (scores.value as any)[key] + delta, updatedAt: Date.now() }
    loadScores()
    uni.showToast({ title: msg, icon: 'none', duration: 1600 })
  } catch (e: any) {
    if (String(e?.message || e) === 'NOT_AUTHED') {
      goLogin()
      return
    }
    const code = String(e?.code || '')
    const msg = String(e?.message || '')
    const hint = code
      ? `加分失败：${code}`
      : msg && msg !== '[object Object]'
        ? `加分失败：${msg}`
        : '加分失败'
    uni.showToast({ title: hint, icon: 'none' })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (userStore.isAuthed) loadScores()
  if (userStore.uid) {
    try {
      avatarLocal.value = String(uni.getStorageSync(`ME_AVATAR_URL_${userStore.uid}`) || '')
    } catch {
    }
  }
})

watch(
  () => userStore.uid,
  (uid) => {
    if (!uid) return
    scoreLoadErrorShown.value = false
    loadScores()
    try {
      avatarLocal.value = String(uni.getStorageSync(`ME_AVATAR_URL_${uid}`) || '')
    } catch {
    }
  },
  { immediate: true },
)

onShow(() => {
  if (userStore.uid) loadScores()
})
</script>

<template>
  <view class="page">
    <view class="header">
      <view class="header-bg" />
      <view class="header-inner">
        <view class="profile">
          <view class="avatar" @click="pickAvatar">
            <image v-if="avatarUrl" class="avatar-img" mode="aspectFill" :src="avatarUrl" />
            <view v-else class="avatar-ph"><text class="avatar-ph-t">ME</text></view>
          </view>

          <view class="info">
            <view class="name-row">
              <text class="name">{{ displayName }}</text>
              <button v-if="isAuthed" class="link" @click="startEditName">编辑</button>
            </view>
            <text class="email">{{ isAuthed ? email : '登录后同步你的成长记录' }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="body">
      <view v-if="!isAuthed" class="card">
        <text class="card-title">开始记录你的提升</text>
        <text class="card-sub">登录后可保存头像、昵称与五维成长得分</text>
        <view class="gap" />
        <MeButton @click="goLogin">去登录</MeButton>
      </view>

      <view v-else class="card">
        <text class="card-title">五维成长</text>
        <text class="card-sub">点击下方任一得分，给自己一次正反馈</text>
        <view class="gap" />

        <view class="chart-wrap">
          <MeRadarChart canvas-id="me-radar" :scores="scores" :max="100" />
        </view>

        <view class="scores">
          <view v-for="k in keys" :key="k" class="score" @click="addScore(k)">
            <text class="score-label">{{ scoreLabels[k] }}</text>
            <text class="score-val">{{ scores[k] }}</text>
            <text class="score-hint">点按 +</text>
          </view>
        </view>
      </view>

      <view v-if="isAuthed && editingName" class="card">
        <text class="card-title">修改昵称</text>
        <view class="gap" />
        <view class="input-wrap">
          <input v-model="nameDraft" class="input" placeholder="输入昵称" />
        </view>
        <view class="row">
          <MeButton variant="secondary" :loading="savingProfile" @click="editingName = false">取消</MeButton>
          <MeButton :loading="savingProfile" @click="saveName">保存</MeButton>
        </view>
      </view>

      <view v-if="loading" class="loading"><text>处理中...</text></view>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  background: #f7f7f7;
}
.header {
  height: 320rpx;
  position: relative;
  overflow: hidden;
}
.header-bg {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(900rpx 420rpx at 10% 10%, rgba(34, 197, 94, 0.55) 0%, rgba(34, 197, 94, 0) 60%),
    radial-gradient(820rpx 420rpx at 90% 20%, rgba(14, 165, 233, 0.55) 0%, rgba(14, 165, 233, 0) 60%),
    linear-gradient(135deg, #ffffff 0%, #f1f5f9 55%, #ffffff 100%);
}
.header-inner {
  position: relative;
  padding: 60rpx 32rpx 0;
}
.profile {
  display: flex;
  align-items: center;
  gap: 18rpx;
}
.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 60rpx;
  overflow: hidden;
  border: 4rpx solid rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.9);
}
.avatar-img {
  width: 120rpx;
  height: 120rpx;
}
.avatar-ph {
  width: 120rpx;
  height: 120rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(17, 24, 39, 0.06);
}
.avatar-ph-t {
  font-size: 34rpx;
  font-weight: 800;
  color: rgba(17, 24, 39, 0.8);
}
.info {
  flex: 1;
  min-width: 0;
}
.name-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.name {
  font-size: 40rpx;
  font-weight: 900;
  color: #111827;
  max-width: 420rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.link {
  height: 54rpx;
  line-height: 54rpx;
  padding: 0 16rpx;
  border-radius: 16rpx;
  background: rgba(255, 255, 255, 0.9);
  border: 2rpx solid rgba(229, 231, 235, 0.9);
  font-size: 24rpx;
  color: rgba(17, 24, 39, 0.7);
}
.email {
  margin-top: 8rpx;
  display: block;
  font-size: 26rpx;
  color: rgba(17, 24, 39, 0.65);
}
.body {
  padding: 18rpx 32rpx 40rpx;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}
.card {
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 24rpx;
  padding: 22rpx;
}
.card-title {
  font-size: 30rpx;
  font-weight: 900;
  color: #111827;
}
.card-sub {
  margin-top: 8rpx;
  display: block;
  font-size: 26rpx;
  color: rgba(17, 24, 39, 0.62);
  line-height: 1.6;
}
.gap {
  height: 14rpx;
}
.chart-wrap {
  display: flex;
  justify-content: center;
}
.scores {
  margin-top: 12rpx;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14rpx;
}
.score {
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  padding: 16rpx 16rpx 14rpx;
  background: #ffffff;
}
.score-label {
  display: block;
  font-size: 26rpx;
  color: rgba(17, 24, 39, 0.72);
  font-weight: 800;
}
.score-val {
  display: block;
  margin-top: 6rpx;
  font-size: 44rpx;
  font-weight: 900;
  color: #16a34a;
}
.score-hint {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: rgba(17, 24, 39, 0.45);
}
.input-wrap {
  height: 92rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 18rpx;
  padding: 0 18rpx;
  display: flex;
  align-items: center;
}
.input {
  flex: 1;
  min-width: 0;
  height: 92rpx;
  font-size: 30rpx;
}
.row {
  margin-top: 16rpx;
  display: flex;
  gap: 14rpx;
}
.loading {
  text-align: center;
  color: rgba(17, 24, 39, 0.55);
  font-size: 26rpx;
  padding: 10rpx 0;
}
</style>
