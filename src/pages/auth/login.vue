<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAuthApi } from '../../composables/api/useAuthApi'
import { useUserStore } from '../../stores/userStore'
import MeButton from '../../components/MeButton.vue'

const authApi = useAuthApi()
const userStore = useUserStore()

const mode = ref<'login' | 'register'>('login')
const email = ref('')
const password = ref('')
const loading = ref(false)
const showPassword = ref(false)

const isAuthed = computed(() => userStore.isAuthed)

function decodeDeep(raw: string) {
  let out = raw
  for (let i = 0; i < 3; i++) {
    try {
      const next = decodeURIComponent(out)
      if (next === out) break
      out = next
    } catch {
      break
    }
  }
  return out
}

const redirect = computed(() => {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  const raw = q.redirect
  if (typeof raw !== 'string' || !raw) return ''
  return decodeDeep(raw)
})

const tabPaths = new Set(['/pages/home/index', '/pages/plan/index', '/pages/shopping/index', '/pages/me/index'])

function normalizeUrl(url: string) {
  if (!url) return ''
  if (url.startsWith('/')) return url
  return `/${url}`
}

function getPageFullPathAt(pages: any[], index: number) {
  const p = pages[index]
  const route = typeof p?.route === 'string' && p.route ? `/${p.route}` : ''
  const options = (p?.options || {}) as Record<string, unknown>
  const keys = Object.keys(options)
  if (!route) return ''
  if (keys.length === 0) return route
  const qs = keys
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(options[k] ?? ''))}`)
    .join('&')
  return `${route}?${qs}`
}

function goTo(url: string) {
  const target = normalizeUrl(url) || '/pages/home/index'
  const base = target.split('?')[0]
  if (tabPaths.has(base)) {
    uni.switchTab({ url: base })
  } else {
    const pages = getCurrentPages() as any[]
    const prev = getPageFullPathAt(pages, pages.length - 2)
    if (prev && prev === target) {
      uni.navigateBack({
        delta: 1,
        fail: () => {
          uni.redirectTo({
            url: target,
            fail: () => {
              uni.reLaunch({ url: target })
            },
          })
        },
      })
      return
    }
    uni.redirectTo({
      url: target,
      fail: () => {
        uni.reLaunch({ url: target })
      },
    })
  }
}

function goAfterLogin() {
  if (redirect.value) {
    goTo(redirect.value)
    return
  }
  uni.navigateBack({
    delta: 1,
    fail: () => {
      uni.switchTab({ url: '/pages/home/index' })
    },
  })
}

const navigated = ref(false)
watch(
  () => isAuthed.value,
  (v) => {
    if (!v) return
    if (!redirect.value) return
    if (navigated.value) return
    navigated.value = true
    goAfterLogin()
  },
  { immediate: true },
)

function validate() {
  if (!email.value.trim()) return '请输入邮箱'
  if (!password.value) return '请输入密码'
  if (password.value.length < 6) return '密码至少 6 位'
  return null
}

async function submit() {
  const err = validate()
  if (err) {
    uni.showToast({ title: err, icon: 'none' })
    return
  }
  loading.value = true
  try {
    if (mode.value === 'login') {
      await authApi.login(email.value.trim(), password.value)
    } else {
      await authApi.register(email.value.trim(), password.value)
    }
    navigated.value = true
    goAfterLogin()
  } catch (e: any) {
    const code = String(e?.code || '')
    const title = mode.value === 'login' ? '登录失败' : '注册失败'
    uni.showToast({ title: code ? `${title}：${code}` : title, icon: 'none' })
  } finally {
    loading.value = false
  }
}

async function signOut() {
  loading.value = true
  try {
    await authApi.signOut()
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <view class="page">
    <image class="bg" src="/static/auth-bg.svg" mode="aspectFill" />
    <view class="bg-mask" />

    <scroll-view scroll-y class="content">
      <view class="hero">
        <view class="brand">
          <text class="logo">ME</text>
          <view class="pill"><text class="pill-text">提升自己 · 从每一次选择开始</text></view>
        </view>
        <text class="desc">登录后可收藏、安排菜单计划与同步购物清单</text>
      </view>

      <view class="panel" v-if="!isAuthed">
        <view class="seg">
          <view class="seg-btn" :class="{ on: mode === 'login' }" @click="mode = 'login'"><text>登录</text></view>
          <view class="seg-btn" :class="{ on: mode === 'register' }" @click="mode = 'register'"><text>注册</text></view>
        </view>

        <view class="field">
          <text class="label">邮箱</text>
          <view class="input-wrap">
            <input v-model="email" class="input" placeholder="name@example.com" />
          </view>
        </view>

        <view class="field">
          <text class="label">密码</text>
          <view class="input-wrap">
            <input v-model="password" class="input" :password="!showPassword" placeholder="至少 6 位" />
            <view class="toggle" @click="showPassword = !showPassword">
              <text class="toggle-text">{{ showPassword ? '隐藏' : '显示' }}</text>
            </view>
          </view>
          <text class="hint">{{ mode === 'login' ? '建议使用常用邮箱，便于找回。' : '注册后可跨设备同步数据。' }}</text>
        </view>

        <view class="actions">
          <MeButton :loading="loading" @click="submit">{{ mode === 'login' ? '开始提升' : '创建账户' }}</MeButton>
          <view class="switch">
            <text class="switch-text">
              {{ mode === 'login' ? '还没有账号？' : '已有账号？' }}
            </text>
            <text class="switch-link" @click="mode = mode === 'login' ? 'register' : 'login'">
              {{ mode === 'login' ? '去注册' : '去登录' }}
            </text>
          </view>
        </view>
      </view>

      <view class="panel" v-else>
        <text class="label">已登录</text>
        <text class="value">{{ userStore.user?.email || userStore.user?.uid }}</text>
        <view class="actions">
          <MeButton :loading="loading" @click="goAfterLogin">进入应用</MeButton>
          <MeButton variant="secondary" :loading="loading" @click="signOut">退出登录</MeButton>
        </view>
      </view>

      <view class="footer">
        <text class="footer-text">ME 只记录你选择的方向，不定义你是谁。</text>
      </view>
    </scroll-view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  background: #0b1220;
}
.page,
.page * {
  box-sizing: border-box;
}
.bg {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}
.bg-mask {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background: rgba(17, 24, 39, 0.18);
}
.content {
  position: relative;
  min-height: 100vh;
  padding: 64rpx 32rpx 40rpx;
  width: 100%;
}
.hero {
  padding: 10rpx 6rpx 22rpx;
}
.brand {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12rpx 16rpx;
}
.logo {
  font-size: 64rpx;
  font-weight: 800;
  color: #111827;
  letter-spacing: 2rpx;
}
.pill {
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.78);
  border: 2rpx solid rgba(229, 231, 235, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  flex: 0 1 auto;
}
.pill-text {
  font-size: 24rpx;
  color: #111827;
  font-weight: 700;
  max-width: 100%;
  white-space: normal;
  line-height: 1.2;
  display: block;
}
.desc {
  margin-top: 14rpx;
  font-size: 28rpx;
  color: rgba(17, 24, 39, 0.72);
  display: block;
  line-height: 1.6;
}
.panel {
  margin-top: 14rpx;
  background: rgba(255, 255, 255, 0.92);
  border: 2rpx solid rgba(229, 231, 235, 0.9);
  border-radius: 28rpx;
  padding: 26rpx 24rpx;
  box-shadow: 0 24rpx 60rpx rgba(17, 24, 39, 0.20);
  width: 100%;
}
.seg {
  height: 80rpx;
  background: rgba(255, 255, 255, 0.8);
  border: 2rpx solid rgba(229, 231, 235, 0.9);
  border-radius: 18rpx;
  display: flex;
  overflow: hidden;
  margin-bottom: 22rpx;
  width: 100%;
}
.seg-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: rgba(17, 24, 39, 0.60);
}
.on {
  background: rgba(34, 197, 94, 0.16);
  color: #0f5132;
  font-weight: 800;
}
.label {
  font-size: 26rpx;
  color: #374151;
  font-weight: 600;
  display: block;
}
.field {
  margin-bottom: 18rpx;
}
.input-wrap {
  margin-top: 12rpx;
  height: 92rpx;
  border: 2rpx solid rgba(229, 231, 235, 0.9);
  border-radius: 18rpx;
  background: rgba(255, 255, 255, 0.92);
  padding: 0 18rpx;
  display: flex;
  align-items: center;
  gap: 14rpx;
  width: 100%;
}
.input {
  flex: 1;
  height: 92rpx;
  font-size: 30rpx;
  color: #111827;
  min-width: 0;
}
.toggle {
  height: 64rpx;
  padding: 0 16rpx;
  border-radius: 16rpx;
  border: 2rpx solid rgba(229, 231, 235, 0.9);
  background: rgba(249, 250, 251, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
}
.toggle-text {
  font-size: 24rpx;
  color: rgba(17, 24, 39, 0.72);
  font-weight: 700;
}
.hint {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: rgba(17, 24, 39, 0.58);
  display: block;
}
.actions {
  margin-top: 10rpx;
}
.switch {
  margin-top: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  flex-wrap: wrap;
}
.switch-text {
  font-size: 26rpx;
  color: rgba(17, 24, 39, 0.62);
}
.switch-link {
  font-size: 26rpx;
  color: #0ea5e9;
  font-weight: 800;
}
.value {
  margin-top: 12rpx;
  font-size: 28rpx;
  color: rgba(17, 24, 39, 0.72);
  display: block;
}
.footer {
  padding: 28rpx 8rpx 0;
}
.footer-text {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.86);
  text-align: center;
  display: block;
}
</style>
