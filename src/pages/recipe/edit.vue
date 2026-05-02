<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { listCategories } from '../../services/repositories/categoryRepo'
import type { Category } from '../../models/category'
import type { RecipeDraft, RecipeIngredient, RecipeStep } from '../../models/recipe'
import { useRecipeApi } from '../../composables/api/useRecipeApi'
import { useUserStore } from '../../stores/userStore'
import { getRecipe } from '../../services/repositories/recipeRepo'
import { removeRecipe } from '../../services/repositories/recipeRepo'
import MeButton from '../../components/MeButton.vue'
import { getCurrentPageFullPath } from '../../utils/nav'

const userStore = useUserStore()
const recipeApi = useRecipeApi()

const categories = ref<Category[]>([])
const loading = ref(false)
const saving = ref(false)

const coverLocal = ref<string | undefined>(undefined)
const editingId = computed(() => {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  return (q.id as string) || ''
})
const prefillCategoryId = computed(() => {
  const pages = getCurrentPages() as any[]
  const q = pages[pages.length - 1]?.options || {}
  return (q.categoryId as string) || ''
})

const form = ref<RecipeDraft>({
  title: '',
  coverUrl: undefined,
  categoryId: '',
  visibility: 'public',
  ingredients: [{ name: '', amount: undefined, unit: '', group: '主料' }],
  steps: [{ order: 1, text: '' }],
  keywords: [],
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

function goBack() {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      uni.switchTab({ url: '/pages/home/index' })
    },
  })
}

function toastSuccess(title: string) {
  uni.showToast({ title, icon: 'success', duration: 900 })
}

function after(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

async function toastThenGo(url: string, title: string) {
  toastSuccess(title)
  await after(350)
  uni.redirectTo({
    url,
    fail: () => {
      uni.reLaunch({ url })
    },
  })
}

function addIngredient() {
  form.value.ingredients.push({ name: '', amount: undefined, unit: '', group: '主料' })
}

function removeIngredient(i: number) {
  if (form.value.ingredients.length <= 1) return
  form.value.ingredients.splice(i, 1)
}

function addStep() {
  const next = form.value.steps.length + 1
  form.value.steps.push({ order: next, text: '' })
}

function removeStep(i: number) {
  if (form.value.steps.length <= 1) return
  form.value.steps.splice(i, 1)
  form.value.steps = form.value.steps.map((s, idx) => ({ ...s, order: idx + 1 }))
}

async function pickCover() {
  const res = await uni.chooseImage({ count: 1, sizeType: ['compressed'] })
  const path = (res.tempFilePaths && res.tempFilePaths[0]) || ''
  if (!path) return
  coverLocal.value = path
}

function validate() {
  if (!form.value.title.trim()) return '请填写菜名'
  if (!form.value.categoryId) return '请选择分类'
  const hasIngredient = form.value.ingredients.some((i) => i.name.trim())
  if (!hasIngredient) return '请至少填写 1 个食材'
  const hasStep = form.value.steps.some((s) => s.text.trim())
  if (!hasStep) return '请至少填写 1 个步骤'
  return null
}

async function save() {
  const err = validate()
  if (err) {
    uni.showToast({ title: err, icon: 'none' })
    return
  }
  saving.value = true
  try {
    const payload: Omit<RecipeDraft, 'keywords'> = {
      title: form.value.title.trim(),
      coverUrl: form.value.coverUrl,
      categoryId: form.value.categoryId,
      visibility: form.value.visibility,
      ingredients: form.value.ingredients
        .map((i) => {
          const name = i.name.trim()
          if (!name) return undefined as any
          const out: any = { name }
          if (typeof i.amount === 'number' && Number.isFinite(i.amount)) out.amount = i.amount
          const unit = i.unit?.trim() || ''
          if (unit) out.unit = unit
          const group = i.group?.trim() || ''
          if (group) out.group = group
          return out
        })
        .filter(Boolean),
      steps: form.value.steps
        .map((s) => ({ order: s.order, text: s.text.trim() }))
        .filter((s) => s.text),
    }

    if (!editingId.value) {
      const id = await recipeApi.create(payload, coverLocal.value)
      const url = `/pages/recipe/detail?id=${encodeURIComponent(id)}`
      await toastThenGo(url, '已创建')
    } else {
      await recipeApi.update(editingId.value, payload, coverLocal.value)
      const url = `/pages/recipe/detail?id=${encodeURIComponent(editingId.value)}`
      await toastThenGo(url, '已保存')
    }
  } catch (e: any) {
    if (String(e?.message || e) === 'NOT_AUTHED') {
      const redirect = getCurrentPageFullPath()
      const url = redirect
        ? `/pages/auth/login?redirect=${encodeURIComponent(redirect)}`
        : '/pages/auth/login'
      uni.navigateTo({ url })
      return
    }
    const stage = String(e?.stage || '')
    const code = String(e?.code || '')
    const msg = String(e?.message || '')
    const prefix =
      stage === 'cover' ? '封面上传失败' : stage === 'firestore' ? '写入数据库失败' : '保存失败'
    const hint = code
      ? `${prefix}：${code}`
      : msg && msg !== '[object Object]'
        ? `${prefix}：${msg}`
        : prefix
    uni.showToast({ title: hint, icon: 'none' })
  } finally {
    saving.value = false
  }
}

async function del() {
  if (!editingId.value) return
  const res = await uni.showModal({ title: '删除菜谱', content: '确认删除该菜谱？此操作不可撤销。' })
  if (!res.confirm) return
  loading.value = true
  try {
    await removeRecipe(editingId.value)
    uni.switchTab({ url: '/pages/home/index' })
  } catch {
    uni.showToast({ title: '删除失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

async function init() {
  if (!ensureAuthed()) return
  loading.value = true
  try {
    categories.value = await listCategories()

    if (editingId.value) {
      const r = await getRecipe(editingId.value)
      if (r) {
        form.value.title = r.title
        form.value.coverUrl = r.coverUrl
        form.value.categoryId = r.categoryId
        form.value.visibility = r.visibility
        form.value.ingredients = (r.ingredients.length ? r.ingredients : [{ name: '' }]) as RecipeIngredient[]
        form.value.steps = (r.steps.length ? r.steps : [{ order: 1, text: '' }]) as RecipeStep[]
      }
    } else {
      if (categories.value.length > 0 && !form.value.categoryId) {
        const wanted = prefillCategoryId.value
        const matched = wanted ? categories.value.find((c) => c.id === wanted) : undefined
        form.value.categoryId = (matched || categories.value[0]).id
      }
    }
  } finally {
    loading.value = false
  }
}

onMounted(init)
</script>

<template>
  <view class="page">
    <view v-if="loading" class="state"><text>加载中...</text></view>
    <view v-else class="content">
      <view class="card">
        <text class="label">菜名 *</text>
        <input v-model="form.title" class="input" placeholder="例如：番茄炒蛋" />
      </view>

      <view class="card">
        <text class="label">分类 *</text>
        <picker
          mode="selector"
          :range="categories.map((c) => c.name)"
          :value="Math.max(0, categories.findIndex((c) => c.id === form.categoryId))"
          @change="(e: any) => (form.categoryId = categories[e.detail.value]?.id || form.categoryId)"
        >
          <view class="picker"><text>{{ categories.find((c) => c.id === form.categoryId)?.name || '请选择' }}</text></view>
        </picker>
      </view>

      <view class="card">
        <view class="row-between">
          <text class="label">封面图</text>
          <button class="link" @click="pickCover">选择图片</button>
        </view>
        <image
          v-if="coverLocal || form.coverUrl"
          class="cover"
          mode="aspectFill"
          :src="coverLocal || form.coverUrl"
        />
        <view v-else class="cover placeholder" />
      </view>

      <view class="card">
        <view class="row-between">
          <text class="label">食材 *</text>
          <button class="link" @click="addIngredient">+ 添加</button>
        </view>
        <view class="list">
          <view v-for="(i, idx) in form.ingredients" :key="idx" class="line">
            <input v-model="i.name" class="i-name" placeholder="食材" />
            <input v-model.number="i.amount" class="i-amt" type="number" placeholder="量" />
            <input v-model="i.unit" class="i-unit" placeholder="单位" />
            <button class="mini" :disabled="form.ingredients.length <= 1" @click="removeIngredient(idx)">删</button>
          </view>
        </view>
      </view>

      <view class="card">
        <view class="row-between">
          <text class="label">步骤 *</text>
          <button class="link" @click="addStep">+ 添加</button>
        </view>
        <view class="list">
          <view v-for="(s, idx) in form.steps" :key="s.order" class="step">
            <view class="badge"><text class="badge-text">{{ s.order }}</text></view>
            <textarea v-model="s.text" class="textarea" auto-height placeholder="描述操作步骤" />
            <button class="mini" :disabled="form.steps.length <= 1" @click="removeStep(idx)">删</button>
          </view>
        </view>
      </view>

      <view v-if="editingId" class="card danger">
        <MeButton variant="danger" @click="del">删除菜谱</MeButton>
      </view>
    </view>

    <view class="bottom">
      <MeButton variant="secondary" :disabled="saving" @click="goBack">返回</MeButton>
      <MeButton :loading="saving" @click="save">保存</MeButton>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding-bottom: 170rpx;
}
.state {
  padding: 120rpx 0;
  text-align: center;
  color: #6b7280;
  font-size: 28rpx;
}
.content {
  padding: 24rpx 32rpx;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.card {
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  padding: 22rpx;
}
.label {
  font-size: 28rpx;
  color: #374151;
  font-weight: 600;
}
.input {
  margin-top: 14rpx;
  height: 88rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  padding: 0 18rpx;
  font-size: 30rpx;
}
.picker {
  margin-top: 14rpx;
  height: 88rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  padding: 0 18rpx;
  display: flex;
  align-items: center;
  color: #111827;
}
.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.link {
  background: transparent;
  color: #2db56a;
  font-size: 28rpx;
}
.cover {
  width: 100%;
  height: 340rpx;
  border-radius: 18rpx;
  margin-top: 16rpx;
}
.placeholder {
  background: #f3f4f6;
}
.list {
  margin-top: 16rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}
.line {
  display: flex;
  gap: 12rpx;
  align-items: center;
}
.i-name {
  flex: 1;
  height: 76rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 14rpx;
  padding: 0 14rpx;
  font-size: 28rpx;
}
.i-amt {
  width: 140rpx;
  height: 76rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 14rpx;
  padding: 0 14rpx;
  font-size: 28rpx;
  text-align: center;
}
.i-unit {
  width: 140rpx;
  height: 76rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 14rpx;
  padding: 0 14rpx;
  font-size: 28rpx;
  text-align: center;
}
.mini {
  width: 76rpx;
  height: 76rpx;
  line-height: 76rpx;
  border-radius: 14rpx;
  border: 2rpx solid #e5e7eb;
  background: #ffffff;
  font-size: 26rpx;
}
.step {
  display: flex;
  gap: 12rpx;
  align-items: flex-start;
}
.badge {
  width: 44rpx;
  height: 44rpx;
  border-radius: 22rpx;
  background: #e9f8f0;
  border: 2rpx solid #2db56a;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  margin-top: 10rpx;
}
.badge-text {
  color: #0f5132;
  font-size: 24rpx;
  font-weight: 700;
}
.textarea {
  flex: 1;
  min-height: 76rpx;
  border: 2rpx solid #e5e7eb;
  border-radius: 14rpx;
  padding: 14rpx;
  font-size: 28rpx;
}
.danger {
  border-color: #fecaca;
}
.bottom {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 18rpx 24rpx 28rpx;
  background: rgba(247, 247, 247, 0.96);
  border-top: 2rpx solid #e5e7eb;
  display: flex;
  gap: 14rpx;
}
</style>
