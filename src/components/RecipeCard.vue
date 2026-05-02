<script setup lang="ts">
import type { Recipe } from '../models/recipe'

defineProps<{ recipe: Recipe }>()

defineEmits<{ (e: 'open', id: string): void }>()
</script>

<template>
  <view class="card" @click="$emit('open', recipe.id)">
    <image v-if="recipe.coverUrl" class="cover" mode="aspectFill" :src="recipe.coverUrl" />
    <view v-else class="cover placeholder" />
    <view class="body">
      <text class="title">{{ recipe.title }}</text>
      <text class="sub">{{ recipe.ingredients.slice(0, 3).map((i) => i.name).join(' / ') }}</text>
    </view>
  </view>
</template>

<style scoped>
.card {
  background: #ffffff;
  border-radius: 20rpx;
  overflow: hidden;
  border: 2rpx solid #e5e7eb;
}
.cover {
  width: 100%;
  height: 320rpx;
}
.placeholder {
  background: #f3f4f6;
}
.body {
  padding: 24rpx;
}
.title {
  font-size: 32rpx;
  font-weight: 600;
  color: #1f2937;
}
.sub {
  margin-top: 10rpx;
  font-size: 26rpx;
  color: #6b7280;
  display: block;
}
</style>

