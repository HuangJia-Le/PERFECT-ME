<script setup lang="ts">
import { computed } from 'vue'
import type { Category } from '../models/category'

const props = defineProps<{
  categories: Category[]
  activeId: string
}>()

const emit = defineEmits<{
  (e: 'change', id: string): void
}>()

const items = computed(() => [{ id: 'all', name: '全部' }, ...props.categories.map((c) => ({ id: c.id, name: c.name }))])

function onTap(id: string) {
  emit('change', id)
}
</script>

<template>
  <scroll-view scroll-y class="sidebar">
    <view v-for="it in items" :key="it.id" class="item" :class="{ active: it.id === activeId }" @click="onTap(it.id)">
      <text class="text">{{ it.name }}</text>
    </view>
  </scroll-view>
</template>

<style scoped>
.sidebar {
  width: 190rpx;
  background: #ffffff;
  border-right: 2rpx solid #e5e7eb;
}
.item {
  padding: 26rpx 18rpx;
  color: #111827;
  font-size: 28rpx;
}
.active {
  background: #fff7ed;
  color: #92400e;
  font-weight: 700;
}
.text {
  display: block;
}
</style>
