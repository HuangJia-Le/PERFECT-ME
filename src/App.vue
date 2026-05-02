<script setup lang="ts">
import { useAuthApi } from './composables/api/useAuthApi'

useAuthApi().initAuthListener()
</script>

<template>
  <slot />
</template>

