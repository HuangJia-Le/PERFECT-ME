<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUserStore } from '../../stores/userStore'
import { useShoppingApi } from '../../composables/api/useShoppingApi'
import type { ShoppingListItem } from '../../models/shopping'
import MeButton from '../../components/MeButton.vue'

const userStore = useUserStore()
const shoppingApi = useShoppingApi()

const listId = ref('')
const key = ref('')
const name = ref('')
const unit = ref('')
const amount = ref<number | undefined>(undefined)
const note = ref('')
const saving = ref(false)

const canSave = computed(() => Boolean(userStore.uid && listId.value && key.value))

function readQuery() {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  listId.value = (q.listId as string) || ''
  key.value = (q.key as string) || ''
  name.value = decodeURIComponent((q.name as string) || '')
  unit.value = decodeURIComponent((q.unit as string) || '')
  note.value = decodeURIComponent((q.note as string) || '')
  const a = q.amount ? Number(q.amount) : undefined
  amount.value = Number.isFinite(a as number) ? (a as number) : undefined
}

async function save() {
  if (!canSave.value) {
    uni.showToast({ title: '请先登录', icon: 'none' })
    return
  }
  saving.value = true
  try {
    const list = await shoppingApi.getWeekList(new Date())
    if (!list || list.id !== listId.value) {
      uni.showToast({ title: '清单已变化，请返回刷新', icon: 'none' })
      return
    }
    const items: ShoppingListItem[] = list.items.map((i) =>
      i.key === key.value
        ? {
            ...i,
            amount: typeof amount.value === 'number' ? amount.value : undefined,
            note: note.value.trim() || undefined,
          }
        : i,
    )
    await shoppingApi.updateItems(listId.value, items)
    uni.navigateBack()
  } catch {
    uni.showToast({ title: '保存失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}

onMounted(readQuery)
</script>

<template>
  <view class="page">
    <view class="card">
      <text class="title">{{ name }}</text>
      <text v-if="unit" class="sub">单位：{{ unit }}</text>
    </view>

    <view class="card">
      <text class="label">数量</text>
      <input v-model.number="amount" class="input" type="number" placeholder="留空表示不合计" />
      <text class="label">备注</text>
      <textarea v-model="note" class="textarea" auto-height placeholder="例如：买大个、选熟的" />
    </view>

    <view class="bottom">
      <MeButton :loading="saving" @click="save">保存</MeButton>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 24rpx 32rpx 170rpx;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}
.card {
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  padding: 22rpx;
}
.title {
  font-size: 36rpx;
  font-weight: 800;
  color: #1f2937;
}
.sub {
  margin-top: 10rpx;
  font-size: 26rpx;
  color: #6b7280;
  display: block;
}
.label {
  margin-top: 14rpx;
  font-size: 26rpx;
  color: #374151;
  font-weight: 600;
  display: block;
}
.input {
  margin-top: 12rpx;
  height: 88rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  padding: 0 18rpx;
  font-size: 30rpx;
}
.textarea {
  margin-top: 12rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  padding: 14rpx 18rpx;
  font-size: 28rpx;
}
.bottom {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 18rpx 24rpx 28rpx;
  background: rgba(247, 247, 247, 0.96);
  border-top: 2rpx solid #e5e7eb;
}
</style>

