<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUserStore } from '../../stores/userStore'
import { listCategories } from '../../services/repositories/categoryRepo'
import type { Category } from '../../models/category'
import type { Recipe } from '../../models/recipe'
import CategoryChips from '../../components/CategoryChips.vue'
import RecipeCard from '../../components/RecipeCard.vue'
import { useMealPlanApi } from '../../composables/api/useMealPlanApi'
import { useRecipeApi } from '../../composables/api/useRecipeApi'
import { getCurrentPageFullPath } from '../../utils/nav'

const userStore = useUserStore()
const planApi = useMealPlanApi()
const recipeApi = useRecipeApi()

const categories = ref<Category[]>([])
const activeCategoryId = ref('all')
const keyword = ref('')
const loading = ref(false)
const recipes = ref<Recipe[]>([])

const date = computed(() => {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  return (q.date as string) || ''
})

const slot = computed(() => {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  return (q.slot as any) || 'dinner'
})

const mode = ref<'all' | 'favorites'>('favorites')

const filtered = computed(() => {
  const base =
    mode.value === 'favorites'
      ? recipes.value.filter((r) => userStore.favoriteSet.has(r.id))
      : recipes.value
  return base.filter((r) => recipeApi.matchLocal(r, keyword.value))
})

function ensureAuthed() {
  if (userStore.isAuthed) return true
  const redirect = getCurrentPageFullPath()
  const url = redirect
    ? `/pages/auth/login?redirect=${encodeURIComponent(redirect)}`
    : '/pages/auth/login'
  uni.navigateTo({ url })
  return false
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
  if (!ensureAuthed()) return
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

async function chooseRecipe(id: string) {
  if (!ensureAuthed()) return
  await planApi.add(date.value, slot.value, id)
  uni.navigateBack()
}

onMounted(init)
</script>

<template>
  <view class="page">
    <view class="top">
      <view class="seg">
        <view class="seg-btn" :class="{ on: mode === 'favorites' }" @click="mode = 'favorites'">
          <text>收藏</text>
        </view>
        <view class="seg-btn" :class="{ on: mode === 'all' }" @click="mode = 'all'">
          <text>全部</text>
        </view>
      </view>
      <view class="search">
        <input v-model="keyword" class="input" placeholder="搜索菜名或食材" confirm-type="search" />
        <view v-if="keyword" class="clear" @click="keyword = ''"><text>清除</text></view>
      </view>
    </view>

    <view class="chips-wrap">
      <CategoryChips :categories="categories" :active-id="activeCategoryId" @change="onChangeCategory" />
    </view>

    <view class="content">
      <view v-if="loading" class="state"><text>加载中...</text></view>
      <view v-else-if="filtered.length === 0" class="state"><text>没有可选的菜谱</text></view>
      <view v-else class="list">
        <RecipeCard v-for="r in filtered" :key="r.id" :recipe="r" @open="chooseRecipe" />
      </view>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
}
.top {
  padding: 24rpx 32rpx 10rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}
.seg {
  height: 80rpx;
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 18rpx;
  display: flex;
  overflow: hidden;
}
.seg-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: #6b7280;
}
.on {
  background: #e9f8f0;
  color: #0f5132;
}
.search {
  height: 88rpx;
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 18rpx;
  display: flex;
  align-items: center;
  padding: 0 24rpx;
  gap: 16rpx;
}
.input {
  flex: 1;
  font-size: 30rpx;
}
.clear {
  font-size: 26rpx;
  color: #6b7280;
}
.chips-wrap {
  padding: 6rpx 0 12rpx;
}
.content {
  padding: 0 32rpx 32rpx;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.state {
  padding: 120rpx 0;
  text-align: center;
  color: #6b7280;
  font-size: 28rpx;
}
</style>
