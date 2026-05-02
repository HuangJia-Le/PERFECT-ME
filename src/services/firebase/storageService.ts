import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { getFirebaseApp } from './app'

export function getFirebaseStorage() {
  return getStorage(getFirebaseApp())
}

function isStorageDisabled() {
  return String((import.meta as any)?.env?.VITE_DISABLE_STORAGE || '') === '1'
}

function getStorageBucketName() {
  const app: any = getFirebaseApp() as any
  return String(app?.options?.storageBucket || '')
}

function toGsUrl(bucketName: string) {
  if (!bucketName) return ''
  if (bucketName.startsWith('gs://')) return bucketName
  return `gs://${bucketName}`
}

async function dataUrlToBlob(dataUrl: string) {
  const res = await fetch(dataUrl)
  return res.blob()
}

async function blobToDataUrl(blob: Blob) {
  if (typeof FileReader === 'undefined') throw Object.assign(new Error('NO_FILE_READER'), { code: 'no-file-reader' })
  return await new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result || ''))
    r.onerror = () => reject(r.error || new Error('READ_FAILED'))
    r.readAsDataURL(blob)
  })
}

function assertDataUrlSize(dataUrl: string) {
  const max = 650_000
  if (dataUrl.length > max) throw Object.assign(new Error('IMAGE_TOO_LARGE'), { code: 'image-too-large' })
}

function assertBlobSize(blob: Blob) {
  const maxBytes = 450_000
  if (typeof blob?.size === 'number' && blob.size > maxBytes) {
    throw Object.assign(new Error('IMAGE_TOO_LARGE'), { code: 'image-too-large' })
  }
}

function getUploadTimeoutMs() {
  const raw = String((import.meta as any)?.env?.VITE_STORAGE_TIMEOUT_MS || '')
  const n = Number(raw)
  if (!Number.isFinite(n) || n <= 0) return 12_000
  return Math.max(500, Math.min(30_000, Math.floor(n)))
}

function withTimeout<T>(p: Promise<T>, ms: number) {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(Object.assign(new Error('UPLOAD_TIMEOUT'), { code: 'upload-timeout' })), ms)
    p.then(
      (v) => {
        clearTimeout(t)
        resolve(v)
      },
      (e) => {
        clearTimeout(t)
        reject(e)
      },
    )
  })
}

function shouldFallbackToDataUrl(err: any) {
  const msg = String(err?.message || err || '')
  const code = String(err?.code || '')
  if (code === 'storage/unauthorized' || code === 'storage/canceled') return false
  if (code === 'storage/retry-limit-exceeded') return true
  if (code === 'upload-timeout') return true
  return (
    msg.includes('net::ERR_FAILED') ||
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError') ||
    msg.includes('network') ||
    msg.includes('(404)') ||
    msg.includes('404') ||
    msg.includes('not found')
  )
}

async function fallbackToDataUrl(blob: Blob) {
  assertBlobSize(blob)
  const dataUrl = await blobToDataUrl(blob)
  assertDataUrlSize(dataUrl)
  return dataUrl
}

async function uploadWithBucket(bucketName: string, key: string, blob: Blob) {
  const app = getFirebaseApp()
  const storage = bucketName ? getStorage(app, toGsUrl(bucketName)) : getStorage(app)
  const r = ref(storage, key)
  await uploadBytes(r, blob, { contentType: blob.type || 'image/jpeg' })
  return await getDownloadURL(r)
}

export async function uploadCoverImage(uid: string, localPathOrDataUrl: string) {
  const key = `recipes/${uid}/${Date.now()}.jpg`

  const blob = localPathOrDataUrl.startsWith('data:')
    ? await dataUrlToBlob(localPathOrDataUrl)
    : await (await fetch(localPathOrDataUrl)).blob()

  if (isStorageDisabled()) {
    return await fallbackToDataUrl(blob)
  }

  const bucket = getStorageBucketName()
  const timeoutMs = getUploadTimeoutMs()
  try {
    return await withTimeout(uploadWithBucket(bucket, key, blob), timeoutMs)
  } catch (e: any) {
    const fallback = bucket.endsWith('.firebasestorage.app')
      ? bucket.replace('.firebasestorage.app', '.appspot.com')
      : ''
    if (fallback && fallback !== bucket) {
      try {
        return await withTimeout(uploadWithBucket(fallback, key, blob), timeoutMs)
      } catch (e2: any) {
        if (shouldFallbackToDataUrl(e2)) return await fallbackToDataUrl(blob)
        throw e2
      }
    }
    if (shouldFallbackToDataUrl(e)) return await fallbackToDataUrl(blob)
    throw e
  }
}

export async function uploadAvatarImage(uid: string, localPathOrDataUrl: string) {
  const key = `avatars/${uid}/${Date.now()}.jpg`

  const blob = localPathOrDataUrl.startsWith('data:')
    ? await dataUrlToBlob(localPathOrDataUrl)
    : await (await fetch(localPathOrDataUrl)).blob()

  if (isStorageDisabled()) {
    return await fallbackToDataUrl(blob)
  }

  const bucket = getStorageBucketName()
  const timeoutMs = getUploadTimeoutMs()
  try {
    return await withTimeout(uploadWithBucket(bucket, key, blob), timeoutMs)
  } catch (e: any) {
    const fallback = bucket.endsWith('.firebasestorage.app')
      ? bucket.replace('.firebasestorage.app', '.appspot.com')
      : ''
    if (fallback && fallback !== bucket) {
      try {
        return await withTimeout(uploadWithBucket(fallback, key, blob), timeoutMs)
      } catch (e2: any) {
        if (shouldFallbackToDataUrl(e2)) return await fallbackToDataUrl(blob)
        throw e2
      }
    }
    if (shouldFallbackToDataUrl(e)) return await fallbackToDataUrl(blob)
    throw e
  }
}
