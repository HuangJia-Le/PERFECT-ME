<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUserStore } from '../../stores/userStore'
import { formatDateYMD, startOfWeekMonday, addDays } from '../../utils/time'
import { useMealPlanApi } from '../../composables/api/useMealPlanApi'
import { useRecipeApi } from '../../composables/api/useRecipeApi'
import type { MealPlanItem, MealSlot } from '../../models/mealPlan'
import type { Recipe } from '../../models/recipe'
import { useShoppingApi } from '../../composables/api/useShoppingApi'

const userStore = useUserStore()
const planApi = useMealPlanApi()
const recipeApi = useRecipeApi()
const shoppingApi = useShoppingApi()

const today = new Date()
const weekStart = ref(startOfWeekMonday(today))
const days = computed(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart.value, i)))
const activeDate = ref(formatDateYMD(today))

const loading = ref(false)
const items = ref<MealPlanItem[]>([])
const recipeMap = ref<Record<string, Recipe>>({})
const generating = ref(false)

const slots: { key: MealSlot; label: string }[] = [
  { key: 'breakfast', label: '早餐' },
  { key: 'lunch', label: '午餐' },
  { key: 'dinner', label: '晚餐' },
  { key: 'snack', label: '加餐' },
]

const range = computed(() => {
  const start = formatDateYMD(weekStart.value)
  const end = formatDateYMD(addDays(weekStart.value, 6))
  return { start, end }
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
    items.value = await planApi.list(range.value.start, range.value.end)
    const ids = Array.from(new Set(items.value.map((i) => i.recipeId)))
    const pairs = await Promise.all(ids.map(async (id) => [id, await recipeApi.byId(id)] as const))
    const next: Record<string, Recipe> = {}
    for (const [id, r] of pairs) {
      if (r) next[id] = r
    }
    recipeMap.value = next
  } finally {
    loading.value = false
  }
}

function prevWeek() {
  weekStart.value = addDays(weekStart.value, -7)
  activeDate.value = formatDateYMD(weekStart.value)
  load()
}

function nextWeek() {
  weekStart.value = addDays(weekStart.value, 7)
  activeDate.value = formatDateYMD(weekStart.value)
  load()
}

function backToThisWeek() {
  weekStart.value = startOfWeekMonday(new Date())
  activeDate.value = formatDateYMD(new Date())
  load()
}

function choose(slot: MealSlot) {
  if (!ensureAuthed()) return
  uni.navigateTo({ url: `/pages/plan/choose?date=${encodeURIComponent(activeDate.value)}&slot=${encodeURIComponent(slot)}` })
}

async function removeItem(id: string) {
  if (!ensureAuthed()) return
  await planApi.remove(id)
  await load()
}

function dayLabel(d: Date) {
  const m = d.getMonth() + 1
  const day = d.getDate()
  const w = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
  return `${m}/${day} 周${w}`
}

function itemsFor(date: string, slot: MealSlot) {
  return items.value.filter((i) => i.date === date && i.slot === slot)
}

async function generateShopping() {
  if (!ensureAuthed()) return
  generating.value = true
  try {
    const inWeek = items.value
    const ids = Array.from(new Set(inWeek.map((i) => i.recipeId)))
    const recipes = (await Promise.all(ids.map((id) => recipeApi.byId(id)))).filter(Boolean) as Recipe[]
    await shoppingApi.generateWeekList(weekStart.value, recipes)
    uni.switchTab({ url: '/pages/shopping/index' })
  } catch {
    uni.showToast({ title: '生成失败', icon: 'none' })
  } finally {
    generating.value = false
  }
}

onMounted(() => {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  if (q.addRecipeId) {
    uni.showToast({ title: '请选择日期与餐次后添加', icon: 'none' })
  }
  load()
})
</script>

<template>
  <view class="page">
    <view class="top">
      <view class="week">
        <button class="wk" @click="prevWeek">上周</button>
        <text class="wk-title">{{ range.start }} ~ {{ range.end }}</text>
        <button class="wk" @click="nextWeek">下周</button>
      </view>
      <view class="sub">
        <button class="wk ghost" @click="backToThisWeek">回到本周</button>
        <button class="wk ghost" @click="generateShopping" :disabled="generating">生成购物清单</button>
      </view>
    </view>

    <scroll-view scroll-x class="days" :show-scrollbar="false">
      <view class="day-row">
        <view
          v-for="d in days"
          :key="formatDateYMD(d)"
          class="day"
          :class="{ active: activeDate === formatDateYMD(d) }"
          @click="activeDate = formatDateYMD(d)"
        >
          <text class="day-text">{{ dayLabel(d) }}</text>
        </view>
      </view>
    </scroll-view>

    <view class="content">
      <view v-if="loading" class="state"><text>加载中...</text></view>
      <view v-else class="slots">
        <view v-for="s in slots" :key="s.key" class="slot">
          <view class="slot-head">
            <text class="slot-title">{{ s.label }}</text>
            <button class="link" @click="choose(s.key)">选择菜谱</button>
          </view>
          <view v-if="itemsFor(activeDate, s.key).length === 0" class="empty">
            <text>未安排</text>
          </view>
          <view v-else class="pick-list">
            <view v-for="i in itemsFor(activeDate, s.key)" :key="i.id" class="pick">
              <text class="pick-title">{{ recipeMap[i.recipeId]?.title || '（菜谱缺失）' }}</text>
              <button class="mini" @click="removeItem(i.id)">移除</button>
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
  padding-bottom: 40rpx;
}
.top {
  padding: 20rpx 32rpx 8rpx;
}
.week {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
}
.wk {
  height: 72rpx;
  line-height: 72rpx;
  padding: 0 18rpx;
  border-radius: 14rpx;
  background: #2db56a;
  color: #ffffff;
  font-size: 26rpx;
}
.ghost {
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  color: #1f2937;
}
.wk-title {
  font-size: 26rpx;
  color: #374151;
}
.sub {
  margin-top: 12rpx;
  display: flex;
  gap: 14rpx;
}
.days {
  padding: 10rpx 0 8rpx;
}
.day-row {
  display: flex;
  padding: 0 32rpx;
  gap: 14rpx;
}
.day {
  padding: 14rpx 18rpx;
  border-radius: 16rpx;
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  white-space: nowrap;
}
.active {
  background: #e9f8f0;
  border-color: #2db56a;
}
.day-text {
  font-size: 26rpx;
  color: #374151;
}
.content {
  padding: 12rpx 32rpx 32rpx;
}
.state {
  padding: 120rpx 0;
  text-align: center;
  color: #6b7280;
  font-size: 28rpx;
}
.slots {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}
.slot {
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  padding: 20rpx;
}
.slot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.slot-title {
  font-size: 30rpx;
  font-weight: 700;
}
.link {
  background: transparent;
  color: #2db56a;
  font-size: 28rpx;
}
.empty {
  margin-top: 12rpx;
  color: #6b7280;
  font-size: 26rpx;
}
.pick-list {
  margin-top: 12rpx;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.pick {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  padding: 14rpx;
}
.pick-title {
  font-size: 28rpx;
  color: #1f2937;
}
.mini {
  height: 64rpx;
  line-height: 64rpx;
  padding: 0 14rpx;
  border-radius: 14rpx;
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  font-size: 26rpx;
}
</style>

