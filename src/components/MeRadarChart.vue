<script setup lang="ts">
import { getCurrentInstance, onMounted, watch } from 'vue'
import type { MeScores, MeScoreKey } from '../models/meScore'
import { scoreLabels } from '../models/meScore'

const props = withDefaults(
  defineProps<{
    canvasId?: string
    scores: MeScores
    max?: number
  }>(),
  { canvasId: 'me-radar', max: 100 },
)

const keys: MeScoreKey[] = ['cooking', 'fitness', 'social', 'learning', 'innovation']

function clamp01(v: number) {
  if (v <= 0) return 0
  if (v >= 1) return 1
  return v
}

function clamp(v: number, min: number, max: number) {
  if (v < min) return min
  if (v > max) return max
  return v
}

function draw() {
  const inst = getCurrentInstance()
  const proxy = inst?.proxy as any
  const ctx = uni.createCanvasContext(props.canvasId, proxy)

  const size = uni.upx2px(520)
  const padding = uni.upx2px(36)
  const cx = size / 2
  const cy = size / 2
  const r = (size / 2) - padding
  const max = props.max || 100

  ctx.clearRect(0, 0, size, size)

  ctx.setFillStyle('rgba(255, 255, 255, 0.85)')
  ctx.fillRect(0, 0, size, size)

  const levels = 4
  for (let l = 1; l <= levels; l += 1) {
    const rr = (r * l) / levels
    ctx.beginPath()
    keys.forEach((_, i) => {
      const ang = (-90 + i * (360 / keys.length)) * (Math.PI / 180)
      const x = cx + rr * Math.cos(ang)
      const y = cy + rr * Math.sin(ang)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.setStrokeStyle('rgba(17, 24, 39, 0.10)')
    ctx.setLineWidth(1)
    ctx.stroke()
  }

  keys.forEach((k, i) => {
    const ang = (-90 + i * (360 / keys.length)) * (Math.PI / 180)
    const x = cx + r * Math.cos(ang)
    const y = cy + r * Math.sin(ang)
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(x, y)
    ctx.setStrokeStyle('rgba(17, 24, 39, 0.10)')
    ctx.setLineWidth(1)
    ctx.stroke()

    const lx = cx + (r + uni.upx2px(20)) * Math.cos(ang)
    const ly = cy + (r + uni.upx2px(20)) * Math.sin(ang)
    ctx.setFillStyle('rgba(17, 24, 39, 0.72)')
    const fontSize = uni.upx2px(22)
    ctx.setFontSize(fontSize)
    const t = scoreLabels[k]
    const w = ctx.measureText(t).width
    const h = fontSize

    ctx.setTextAlign('center')
    ctx.setTextBaseline('middle')

    const safe = uni.upx2px(10)
    const tx = clamp(lx, safe + w / 2, size - safe - w / 2)
    const ty = clamp(ly, safe + h / 2, size - safe - h / 2)
    ctx.fillText(t, tx, ty)
  })

  ctx.beginPath()
  keys.forEach((k, i) => {
    const v = clamp01((Number((props.scores as any)[k] || 0)) / max)
    const ang = (-90 + i * (360 / keys.length)) * (Math.PI / 180)
    const x = cx + r * v * Math.cos(ang)
    const y = cy + r * v * Math.sin(ang)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
  ctx.setFillStyle('rgba(34, 197, 94, 0.18)')
  ctx.fill()
  ctx.setStrokeStyle('rgba(34, 197, 94, 0.80)')
  ctx.setLineWidth(2)
  ctx.stroke()

  keys.forEach((k, i) => {
    const v = clamp01((Number((props.scores as any)[k] || 0)) / max)
    const ang = (-90 + i * (360 / keys.length)) * (Math.PI / 180)
    const x = cx + r * v * Math.cos(ang)
    const y = cy + r * v * Math.sin(ang)
    ctx.beginPath()
    ctx.arc(x, y, uni.upx2px(6), 0, Math.PI * 2)
    ctx.setFillStyle('rgba(34, 197, 94, 0.95)')
    ctx.fill()
  })

  ctx.draw()
}

onMounted(() => draw())
watch(
  () => props.scores,
  () => draw(),
  { deep: true },
)
</script>

<template>
  <canvas class="c" :canvas-id="canvasId" :id="canvasId" type="2d" />
</template>

<style scoped>
.c {
  width: 520rpx;
  height: 520rpx;
  border-radius: 28rpx;
  overflow: hidden;
}
</style>
