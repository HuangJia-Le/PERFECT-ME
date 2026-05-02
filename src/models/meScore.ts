export type MeScoreKey = 'cooking' | 'fitness' | 'social' | 'learning' | 'innovation'

export type MeScores = Record<MeScoreKey, number> & {
  updatedAt: number
}

export const defaultScores: MeScores = {
  cooking: 0,
  fitness: 0,
  social: 0,
  learning: 0,
  innovation: 0,
  updatedAt: 0,
}

export const scoreLabels: Record<MeScoreKey, string> = {
  cooking: '厨艺',
  fitness: '健身',
  social: '社交',
  learning: '学习',
  innovation: '创新',
}
