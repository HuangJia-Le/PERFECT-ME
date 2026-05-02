<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRecipeApi } from '../../composables/api/useRecipeApi'
import { useFavoriteApi } from '../../composables/api/useFavoriteApi'
import { useUserStore } from '../../stores/userStore'
import type { Recipe } from '../../models/recipe'
import { getCurrentPageFullPath } from '../../utils/nav'

const userStore = useUserStore()
const recipeApi = useRecipeApi()
const favApi = useFavoriteApi()

const recipe = ref<Recipe | null>(null)
const loading = ref(false)
const toggling = ref(false)

const recipeId = computed(() => {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  return (q.id as string) || ''
})

const isFav = computed(() => (recipe.value ? favApi.isFav(recipe.value.id) : false))

function goBack() {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      uni.switchTab({ url: '/pages/home/index' })
    },
  })
}

async function load() {
  if (!recipeId.value) return
  loading.value = true
  try {
    recipe.value = await recipeApi.byId(recipeId.value)
  } finally {
    loading.value = false
  }
}

async function toggleFav() {
  if (!recipe.value) return
  if (!userStore.isAuthed) {
    const redirect = getCurrentPageFullPath()
    const url = redirect
      ? `/pages/auth/login?redirect=${encodeURIComponent(redirect)}`
      : '/pages/auth/login'
    uni.navigateTo({ url })
    return
  }
  toggling.value = true
  try {
    await favApi.toggle(recipe.value.id)
  } catch {
    uni.showToast({ title: '操作失败', icon: 'none' })
  } finally {
    toggling.value = false
  }
}

function goEdit() {
  if (!recipe.value) return
  uni.navigateTo({ url: `/pages/recipe/edit?id=${encodeURIComponent(recipe.value.id)}` })
}

function addToPlan() {
  if (!recipe.value) return
  if (!userStore.isAuthed) {
    const redirect = getCurrentPageFullPath()
    const url = redirect
      ? `/pages/auth/login?redirect=${encodeURIComponent(redirect)}`
      : '/pages/auth/login'
    uni.navigateTo({ url })
    return
  }
  uni.navigateTo({ url: `/pages/plan/index?addRecipeId=${encodeURIComponent(recipe.value.id)}` })
}

function genShopping() {
  if (!recipe.value) return
  if (!userStore.isAuthed) {
    const redirect = getCurrentPageFullPath()
    const url = redirect
      ? `/pages/auth/login?redirect=${encodeURIComponent(redirect)}`
      : '/pages/auth/login'
    uni.navigateTo({ url })
    return
  }
  uni.navigateTo({ url: `/pages/shopping/index?fromRecipeId=${encodeURIComponent(recipe.value.id)}` })
}

onMounted(load)
</script>

<template>
  <view class="page">
    <view v-if="loading" class="state"><text>加载中...</text></view>
    <view v-else-if="!recipe" class="state">
      <text>菜谱不存在</text>
      <button class="back" @click="goBack">返回</button>
    </view>
    <view v-else class="content">
      <image v-if="recipe.coverUrl" class="cover" mode="aspectFill" :src="recipe.coverUrl" />
      <view v-else class="cover placeholder" />

      <view class="header">
        <text class="title">{{ recipe.title }}</text>
        <view class="header-actions">
          <button class="link" @click="goBack">返回</button>
          <button v-if="userStore.uid === recipe.createdBy" class="link" @click="goEdit">编辑</button>
        </view>
      </view>

      <view class="section">
        <text class="section-title">用料</text>
        <view class="ing-list">
          <view v-for="(i, idx) in recipe.ingredients" :key="idx" class="ing-row">
            <text class="ing-name">{{ i.name }}</text>
            <text class="ing-amt">{{ i.amount ?? '' }}{{ i.unit ?? '' }}</text>
          </view>
        </view>
      </view>

      <view class="section">
        <text class="section-title">步骤</text>
        <view class="step-list">
          <view v-for="s in recipe.steps" :key="s.order" class="step">
            <view class="badge"><text class="badge-text">{{ s.order }}</text></view>
            <text class="step-text">{{ s.text }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="bottom">
      <button class="btn" :class="{ ghost: isFav }" :disabled="toggling" @click="toggleFav">
        <text>{{ isFav ? '已收藏' : '收藏' }}</text>
      </button>
      <button class="btn ghost" @click="addToPlan"><text>加入计划</text></button>
      <button class="btn ghost" @click="genShopping"><text>生成清单</text></button>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding-bottom: 160rpx;
}
.state {
  padding: 120rpx 0;
  text-align: center;
  color: #6b7280;
  font-size: 28rpx;
}
.back {
  margin-top: 24rpx;
  display: inline-flex;
  height: 72rpx;
  padding: 0 22rpx;
  border-radius: 14rpx;
  border: 2rpx solid #e5e7eb;
  background: #ffffff;
  color: #111827;
  font-size: 28rpx;
  align-items: center;
  justify-content: center;
}
.content {
  padding: 24rpx 32rpx;
}
.cover {
  width: 100%;
  height: 380rpx;
  border-radius: 20rpx;
}
.placeholder {
  background: #f3f4f6;
}
.header {
  margin-top: 20rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 18rpx;
}
.title {
  font-size: 40rpx;
  font-weight: 700;
}
.link {
  background: transparent;
  color: #2db56a;
  font-size: 30rpx;
}
.section {
  margin-top: 28rpx;
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  padding: 22rpx;
}
.section-title {
  font-size: 32rpx;
  font-weight: 600;
}
.ing-list {
  margin-top: 14rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}
.ing-row {
  display: flex;
  justify-content: space-between;
  font-size: 28rpx;
}
.ing-name {
  color: #1f2937;
}
.ing-amt {
  color: #6b7280;
}
.step-list {
  margin-top: 16rpx;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}
.step {
  display: flex;
  gap: 14rpx;
}
.badge {
  width: 44rpx;
  height: 44rpx;
  border-radius: 22rpx;
  background: #e9f8f0;
  border: 2rpx solid #2db56a;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
}
.badge-text {
  color: #0f5132;
  font-size: 24rpx;
  font-weight: 700;
}
.step-text {
  font-size: 28rpx;
  color: #1f2937;
  line-height: 1.5;
}
.bottom {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 18rpx 24rpx 28rpx;
  display: flex;
  gap: 14rpx;
  background: rgba(247, 247, 247, 0.96);
  border-top: 2rpx solid #e5e7eb;
}
.btn {
  flex: 1;
  height: 88rpx;
  border-radius: 16rpx;
  background: #2db56a;
  color: #ffffff;
  font-size: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ghost {
  background: #ffffff;
  color: #1f2937;
  border: 2rpx solid #e5e7eb;
}
</style>
