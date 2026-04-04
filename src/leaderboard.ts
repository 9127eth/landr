export interface ScoreEntry {
  name: string
  score: number
  timestamp: number
}

const SCORES_KEY = 'landr_scores'
const USERNAME_KEY = 'landr_username'

export function getUsername(): string | null {
  return localStorage.getItem(USERNAME_KEY)
}

export function setUsername(name: string): void {
  localStorage.setItem(USERNAME_KEY, name.trim().slice(0, 20) || 'LandrX')
}

export function saveScore(score: number): void {
  const name = getUsername() || 'LandrX'
  const scores = getScores()
  scores.push({ name, score, timestamp: Date.now() })
  scores.sort((a, b) => b.score - a.score)
  localStorage.setItem(SCORES_KEY, JSON.stringify(scores.slice(0, 50)))
}

export function getScores(): ScoreEntry[] {
  try {
    return JSON.parse(localStorage.getItem(SCORES_KEY) || '[]')
  } catch {
    return []
  }
}

export function getPersonalBest(): number {
  const name = getUsername()
  if (!name) return 0
  return getScores()
    .filter(s => s.name === name)
    .reduce((max, s) => Math.max(max, s.score), 0)
}
