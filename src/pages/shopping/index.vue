<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUserStore } from '../../stores/userStore'
import { useShoppingApi } from '../../composables/api/useShoppingApi'
import { useRecipeApi } from '../../composables/api/useRecipeApi'
import type { ShoppingList, ShoppingListItem } from '../../models/shopping'
import type { Recipe } from '../../models/recipe'
import { formatDateYMD, startOfWeekMonday, addDays } from '../../utils/time'

const userStore = useUserStore()
const shoppingApi = useShoppingApi()
const recipeApi = useRecipeApi()

const loading = ref(false)
const list = ref<ShoppingList | null>(null)
const updating = ref(false)

const weekStart = computed(() => startOfWeekMonday(new Date()))
const range = computed(() => {
  const start = formatDateYMD(weekStart.value)
  const end = formatDateYMD(addDays(weekStart.value, 6))
  return { start, end }
})

const grouped = computed(() => {
  const map = new Map<string, ShoppingListItem[]>()
  for (const item of list.value?.items || []) {
    const g = item.group || '其他'
    const arr = map.get(g) || []
    arr.push(item)
    map.set(g, arr)
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }))
})

function ensureAuthed() {
  if (userStore.isAuthed) return true
  uni.navigateTo({ url: '/pages/auth/login' })
  return false
}

async function load() {
  if (!ensureAuthed()) return
  loading.value = true
  try {
    list.value = await shoppingApi.getWeekList(new Date())
  } finally {
    loading.value = false
  }
}

async function generateFromRecipe(recipeId: string) {
  if (!ensureAuthed()) return
  loading.value = true
  try {
    const r = await recipeApi.byId(recipeId)
    if (!r) throw new Error('NOT_FOUND')
    const recipes: Recipe[] = [r]
    list.value = await shoppingApi.generateWeekList(new Date(), recipes)
    uni.showToast({ title: '已生成', icon: 'none' })
  } catch {
    uni.showToast({ title: '生成失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

async function toggleChecked(key: string) {
  if (!list.value) return
  const items = list.value.items.map((i) => (i.key === key ? { ...i, checked: !i.checked } : i))
  list.value = { ...list.value, items }
  if (!ensureAuthed()) return
  updating.value = true
  try {
    await shoppingApi.updateItems(list.value.id, items)
  } finally {
    updating.value = false
  }
}

function openEdit(item: ShoppingListItem) {
  if (!list.value) return
  const q = [
    `listId=${encodeURIComponent(list.value.id)}`,
    `key=${encodeURIComponent(item.key)}`,
    `name=${encodeURIComponent(item.name)}`,
    `unit=${encodeURIComponent(item.unit || '')}`,
    `amount=${encodeURIComponent(item.amount ?? '')}`,
    `note=${encodeURIComponent(item.note || '')}`,
  ].join('&')
  uni.navigateTo({ url: `/pages/shopping/editItem?${q}` })
}

async function clearList() {
  if (!list.value) return
  const res = await uni.showModal({ title: '清空清单', content: '确认清空本周购物清单？' })
  if (!res.confirm) return
  const items: ShoppingListItem[] = []
  list.value = { ...list.value, items }
  if (!ensureAuthed()) return
  updating.value = true
  try {
    await shoppingApi.updateItems(list.value.id, items)
  } finally {
    updating.value = false
  }
}

onMounted(async () => {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  await load()
  if (q.fromRecipeId) {
    await generateFromRecipe(q.fromRecipeId)
  }
})
</script>

<template>
  <view class="page">
    <view class="top">
      <text class="title">{{ range.start }} ~ {{ range.end }}</text>
      <button class="btn ghost" :disabled="updating" @click="clearList">清空</button>
    </view>

    <view class="content">
      <view v-if="loading" class="state"><text>加载中...</text></view>
      <view v-else-if="!list || list.items.length === 0" class="state">
        <text>清单为空</text>
        <view class="gap" />
        <button class="btn" @click="uni.switchTab({ url: '/pages/plan/index' })">去菜单计划生成</button>
      </view>
      <view v-else class="groups">
        <view v-for="g in grouped" :key="g.group" class="group">
          <text class="g-title">{{ g.group }}</text>
          <view class="items">
            <view v-for="it in g.items" :key="it.key" class="item" :class="{ done: it.checked }">
              <view class="left" @click="toggleChecked(it.key)">
                <view class="box" :class="{ on: it.checked }" />
                <text class="name">{{ it.name }}</text>
              </view>
              <view class="right" @click="openEdit(it)">
                <text class="amt">{{ it.amount ?? '' }}{{ it.unit ?? '' }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
}
.top {
  padding: 22rpx 32rpx 12rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.title {
  font-size: 28rpx;
  color: #374151;
}
.content {
  padding: 12rpx 32rpx 32rpx;
}
.state {
  padding: 140rpx 0;
  text-align: center;
  color: #6b7280;
  font-size: 28rpx;
}
.gap {
  height: 16rpx;
}
.btn {
  height: 88rpx;
  line-height: 88rpx;
  border-radius: 16rpx;
  background: #2db56a;
  color: #ffffff;
  font-size: 30rpx;
}
.ghost {
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  color: #1f2937;
  padding: 0 18rpx;
  height: 72rpx;
  line-height: 72rpx;
  font-size: 26rpx;
}
.groups {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}
.group {
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  padding: 18rpx;
}
.g-title {
  font-size: 30rpx;
  font-weight: 700;
}
.items {
  margin-top: 14rpx;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  padding: 14rpx;
}
.done {
  opacity: 0.55;
}
.left {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex: 1;
}
.box {
  width: 36rpx;
  height: 36rpx;
  border-radius: 10rpx;
  border: 2rpx solid #2db56a;
}
.on {
  background: #2db56a;
}
.name {
  font-size: 28rpx;
  color: #1f2937;
}
.right {
  padding-left: 10rpx;
}
.amt {
  font-size: 28rpx;
  color: #374151;
}
</style>
