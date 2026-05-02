<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import CategorySidebar from '../../components/CategorySidebar.vue'
import RecipeCard from '../../components/RecipeCard.vue'
import { listCategories } from '../../services/repositories/categoryRepo'
import { useRecipeApi } from '../../composables/api/useRecipeApi'
import { useUserStore } from '../../stores/userStore'
import { uploadCoverImage } from '../../services/firebase/storageService'
import type { Category } from '../../models/category'
import type { Recipe } from '../../models/recipe'
import { getCurrentPageFullPath } from '../../utils/nav'

const userStore = useUserStore()
const recipeApi = useRecipeApi()

const categories = ref<Category[]>([])
const activeCategoryId = ref('all')
const keyword = ref('')
const loading = ref(false)
const recipes = ref<Recipe[]>([])
const bannerUrl = ref<string>((uni.getStorageSync('ME_HOME_BANNER_URL') as string) || '')

const filtered = computed(() => recipes.value.filter((r) => recipeApi.matchLocal(r, keyword.value)))

function openRecipe(id: string) {
  uni.navigateTo({ url: `/pages/recipe/detail?id=${encodeURIComponent(id)}` })
}

function goNew() {
  if (!userStore.isAuthed) {
    const redirect = getCurrentPageFullPath()
    const url = redirect
      ? `/pages/auth/login?redirect=${encodeURIComponent(redirect)}`
      : '/pages/auth/login'
    uni.navigateTo({ url })
    return
  }
  const url =
    activeCategoryId.value && activeCategoryId.value !== 'all'
      ? `/pages/recipe/edit?categoryId=${encodeURIComponent(activeCategoryId.value)}`
      : '/pages/recipe/edit'
  uni.navigateTo({ url })
}

async function pickBanner() {
  if (!userStore.isAuthed || !userStore.uid) {
    const redirect = getCurrentPageFullPath()
    const url = redirect
      ? `/pages/auth/login?redirect=${encodeURIComponent(redirect)}`
      : '/pages/auth/login'
    uni.navigateTo({ url })
    return
  }
  const res = await uni.chooseImage({ count: 1, sizeType: ['compressed'] })
  const path = (res.tempFilePaths && res.tempFilePaths[0]) || ''
  if (!path) return
  const prev = bannerUrl.value
  bannerUrl.value = path
  uni.showLoading({ title: '上传中...' })
  try {
    const url = await uploadCoverImage(userStore.uid, path)
    bannerUrl.value = url
    try {
      uni.setStorageSync('ME_HOME_BANNER_URL', url)
    } catch {
    }
    uni.showToast({ title: '已更新', icon: 'success' })
  } catch (e: any) {
    bannerUrl.value = prev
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
  }
}

async function reload() {
  loading.value = true
  try {
    recipes.value = await recipeApi.list({ categoryId: activeCategoryId.value })
  } finally {
    loading.value = false
  }
}

async function init() {
  loading.value = true
  try {
    categories.value = await listCategories()
    recipes.value = await recipeApi.list({ categoryId: 'all' })
  } finally {
    loading.value = false
  }
}

function onChangeCategory(id: string) {
  activeCategoryId.value = id
  reload()
}

onMounted(() => {
  init()
})

onShow(() => {
  if (categories.value.length === 0) {
    init()
    return
  }
  reload()
})
</script>

<template>
  <view class="page">
    <view class="banner">
      <image v-if="bannerUrl" class="banner-img" mode="aspectFill" :src="bannerUrl" />
      <view v-else class="banner-img placeholder" />
      <view class="banner-mask" />
      <view class="banner-top">
        <text class="title">菜谱</text>
        <button class="banner-btn" @click="pickBanner">{{ bannerUrl ? '更换背景' : '上传背景' }}</button>
      </view>
    </view>

    <view class="body">
      <CategorySidebar :categories="categories" :active-id="activeCategoryId" @change="onChangeCategory" />

      <view class="main">
        <view class="toolbar">
          <view class="search">
            <input v-model="keyword" class="input" placeholder="搜索菜名或食材" confirm-type="search" />
            <view v-if="keyword" class="clear" @click="keyword = ''"><text>清除</text></view>
          </view>
          <button class="new-btn" @click="goNew">+ 上传新菜</button>
        </view>

        <scroll-view scroll-y class="list-wrap">
          <view v-if="loading" class="state"><text>加载中...</text></view>
          <view v-else-if="filtered.length === 0" class="state">
            <text>没有匹配的菜谱</text>
            <view class="gap" />
            <button class="btn-secondary" @click="keyword = ''; activeCategoryId = 'all'; reload()">清除筛选</button>
          </view>
          <view v-else class="list">
            <RecipeCard v-for="r in filtered" :key="r.id" :recipe="r" @open="openRecipe" />
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  background: #f7f7f7;
  display: flex;
  flex-direction: column;
}
.banner {
  height: 320rpx;
  position: relative;
  overflow: hidden;
}
.banner-img {
  width: 100%;
  height: 320rpx;
}
.placeholder {
  background: #fde68a;
}
.banner-mask {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 160rpx;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.38) 100%);
}
.banner-top {
  position: absolute;
  left: 24rpx;
  right: 24rpx;
  top: 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.title {
  color: #111827;
  font-size: 38rpx;
  font-weight: 800;
}
.banner-btn {
  height: 72rpx;
  line-height: 72rpx;
  padding: 0 22rpx;
  border-radius: 18rpx;
  background: rgba(255, 255, 255, 0.9);
  border: 2rpx solid rgba(229, 231, 235, 0.9);
  font-size: 26rpx;
  color: #111827;
}
.body {
  flex: 1;
  display: flex;
  overflow: hidden;
  height: calc(100vh - 320rpx);
}
.main {
  flex: 1;
  padding: 18rpx 22rpx 22rpx;
  display: flex;
  flex-direction: column;
}
.search {
  height: 76rpx;
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 18rpx;
  display: flex;
  align-items: center;
  padding: 0 20rpx;
  gap: 16rpx;
}
.input {
  flex: 1;
  font-size: 28rpx;
}
.clear {
  font-size: 26rpx;
  color: #6b7280;
}
.toolbar {
  display: flex;
  gap: 14rpx;
  align-items: center;
}
.new-btn {
  height: 76rpx;
  line-height: 76rpx;
  padding: 0 18rpx;
  border-radius: 18rpx;
  background: #f59e0b;
  color: #111827;
  font-size: 26rpx;
  font-weight: 700;
  border: 2rpx solid #f59e0b;
}
.list-wrap {
  flex: 1;
  margin-top: 18rpx;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.state {
  padding: 100rpx 0;
  text-align: center;
  color: #6b7280;
  font-size: 28rpx;
}
.gap {
  height: 16rpx;
}
.btn-secondary {
  height: 88rpx;
  line-height: 88rpx;
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  font-size: 30rpx;
}
</style>
