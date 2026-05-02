<script setup lang="ts">
defineProps<{
  variant?: 'primary' | 'secondary' | 'danger'
  disabled?: boolean
  loading?: boolean
}>()

defineEmits<{ (e: 'click'): void }>()
</script>

<template>
  <button
    class="me-btn"
    :class="[`v-${variant || 'primary'}`, { disabled: disabled || loading }]"
    :disabled="disabled || loading"
    @click="$emit('click')"
  >
    <text v-if="loading">加载中...</text>
    <slot v-else />
  </button>
</template>

<style scoped>
.me-btn {
  height: 88rpx;
  border-radius: 16rpx;
  font-size: 30rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.v-primary {
  background: #2db56a;
  color: #ffffff;
}
.v-secondary {
  background: #ffffff;
  color: #1f2937;
  border: 2rpx solid #e5e7eb;
}
.v-danger {
  background: #ef4444;
  color: #ffffff;
}
.disabled {
  opacity: 0.6;
}
</style>

