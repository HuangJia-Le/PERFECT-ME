<script setup lang="ts">
import type { Category } from '../models/category'

defineProps<{ categories: Category[]; activeId: string }>()
defineEmits<{ (e: 'change', id: string): void }>()
</script>

<template>
  <scroll-view scroll-x class="chips" :show-scrollbar="false">
    <view class="row">
      <view class="chip" :class="{ active: activeId === 'all' }" @click="$emit('change', 'all')">
        <text>全部</text>
      </view>
      <view
        v-for="c in categories"
        :key="c.id"
        class="chip"
        :class="{ active: activeId === c.id }"
        @click="$emit('change', c.id)"
      >
        <text>{{ c.name }}</text>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped>
.chips {
  width: 100%;
}
.row {
  display: flex;
  padding: 0 32rpx;
  gap: 16rpx;
}
.chip {
  padding: 14rpx 22rpx;
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 999rpx;
  font-size: 26rpx;
  color: #374151;
  white-space: nowrap;
}
.active {
  background: #e9f8f0;
  border-color: #2db56a;
  color: #0f5132;
}
</style>

