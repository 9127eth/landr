import {
  getUsername,
  setUsername,
  getScores,
  getPersonalBest,
  type ScoreEntry,
} from './leaderboard'

export type GameMode = 'practice' | 'normal'

export class UI {
  onStartGame: ((mode: GameMode) => void) | null = null
  onReturnToMenu: (() => void) | null = null
  onSpawnPlane: (() => void) | null = null
  onSpawnHelicopter: (() => void) | null = null

  private scoreEl!: HTMLElement
  private modeEl!: HTMLElement
  private usernameEl!: HTMLElement
  private feedbackEl!: HTMLElement

  constructor() {
    this.buildDOM()
    this.wireEvents()
  }

  private el(id: string): HTMLElement {
    return document.getElementById(id)!
  }

  private buildDOM() {
    const c = document.createElement('div')
    c.id = 'ui-container'
    c.innerHTML = `
      <div id="username-modal" class="modal" style="display:none">
        <div class="modal-content">
          <h1 class="logo">LANDR</h1>
          <p class="tagline">Guide aircraft to safe landings</p>
          <div class="input-group">
            <label for="username-input">Enter your name</label>
            <input type="text" id="username-input" maxlength="20" placeholder="LandrX" />
          </div>
          <button id="username-submit" class="btn primary">Let's Go</button>
        </div>
      </div>

      <div id="main-menu" class="modal" style="display:none">
        <div class="modal-content">
          <h1 class="logo">LANDR</h1>
          <p class="tagline">Airport Landing Controller</p>
          <div class="menu-modes">
            <button id="btn-practice" class="btn secondary">Practice Mode</button>
            <p class="mode-desc">Slower speed &middot; No game over</p>
            <button id="btn-normal" class="btn primary">Normal Mode</button>
            <p class="mode-desc">Increasing difficulty &middot; High scores</p>
          </div>
          <div class="menu-footer">
            <button id="btn-lb-menu" class="btn small">Leaderboard</button>
            <button id="btn-rename" class="btn small">Change Name</button>
          </div>
          <p id="welcome-text" class="welcome"></p>
        </div>
      </div>

      <div id="hud" style="display:none">
        <div id="hud-top">
          <span id="hud-mode">PRACTICE</span>
          <span id="hud-score">Score: 0</span>
          <span id="hud-username"></span>
          <button id="btn-lb-hud" class="btn-hud">Leaderboard</button>
          <button id="btn-menu-hud" class="btn-hud">Menu</button>
        </div>
        <div id="hud-bottom">
          <button id="btn-spawn-plane" class="btn-spawn">+ Plane</button>
          <button id="btn-spawn-heli" class="btn-spawn">+ Helicopter</button>
          <span id="hud-hint">Click aircraft &rarr; Draw path to runway/helipad &middot; V = toggle camera &middot; Right-drag = pan/look</span>
        </div>
        <div id="feedback"></div>
      </div>

      <div id="leaderboard-panel" class="modal" style="display:none">
        <div class="modal-content lb-content">
          <h2>Leaderboard</h2>
          <p id="personal-best"></p>
          <table id="lb-table">
            <thead><tr><th>Rank</th><th>Name</th><th>Score</th></tr></thead>
            <tbody id="lb-body"></tbody>
          </table>
          <button id="btn-close-lb" class="btn secondary">Close</button>
        </div>
      </div>

      <div id="gameover-panel" class="modal" style="display:none">
        <div class="modal-content">
          <h2 class="gameover-title">Game Over</h2>
          <p id="final-score"></p>
          <p id="final-best"></p>
          <button id="btn-retry" class="btn primary">Play Again</button>
          <button id="btn-go-menu" class="btn secondary">Main Menu</button>
        </div>
      </div>

      <div id="instructions" style="display:none">
        <h3>How to Play</h3>
        <ul>
          <li><b>Click</b> a blinking aircraft to select</li>
          <li><b>Click &amp; drag</b> on ground to draw flight path</li>
          <li>Guide planes to the <b>runway</b>, helicopters to the <b>helipad (H)</b></li>
          <li><b>V</b> &mdash; toggle 3D explore camera</li>
          <li><b>WASD</b> + right-drag &mdash; move/look in 3D</li>
          <li><b>Scroll</b> &mdash; zoom &middot; <b>Right-drag</b> &mdash; pan (top-down)</li>
          <li><b>Esc</b> &mdash; deselect aircraft</li>
        </ul>
        <button id="btn-close-instr" class="btn small">Got it!</button>
      </div>`
    document.body.appendChild(c)

    this.scoreEl = this.el('hud-score')
    this.modeEl = this.el('hud-mode')
    this.usernameEl = this.el('hud-username')
    this.feedbackEl = this.el('feedback')
  }

  private wireEvents() {
    this.el('username-submit').addEventListener('click', () => {
      const val =
        (this.el('username-input') as HTMLInputElement).value.trim() || 'LandrX'
      setUsername(val)
      this.hide('username-modal')
      this.showMainMenu()
    })

    this.el('username-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.el('username-submit').click()
    })

    this.el('btn-practice').addEventListener('click', () => {
      this.hide('main-menu')
      this.showHUD('practice')
      this.onStartGame?.('practice')
    })

    this.el('btn-normal').addEventListener('click', () => {
      this.hide('main-menu')
      this.showHUD('normal')
      this.onStartGame?.('normal')
    })

    this.el('btn-lb-menu').addEventListener('click', () =>
      this.showLeaderboard()
    )
    this.el('btn-lb-hud').addEventListener('click', () =>
      this.showLeaderboard()
    )
    this.el('btn-close-lb').addEventListener('click', () =>
      this.hide('leaderboard-panel')
    )

    this.el('btn-rename').addEventListener('click', () => {
      this.hide('main-menu')
      this.show('username-modal')
      const inp = this.el('username-input') as HTMLInputElement
      inp.value = getUsername() || ''
      inp.focus()
    })

    this.el('btn-spawn-plane').addEventListener('click', () =>
      this.onSpawnPlane?.()
    )
    this.el('btn-spawn-heli').addEventListener('click', () =>
      this.onSpawnHelicopter?.()
    )

    this.el('btn-retry').addEventListener('click', () => {
      this.hide('gameover-panel')
      this.showHUD('normal')
      this.onStartGame?.('normal')
    })

    this.el('btn-go-menu').addEventListener('click', () => {
      this.hide('gameover-panel')
      this.showMainMenu()
      this.onReturnToMenu?.()
    })

    this.el('btn-menu-hud').addEventListener('click', () => {
      this.hide('hud')
      this.showMainMenu()
      this.onReturnToMenu?.()
    })

    this.el('btn-close-instr').addEventListener('click', () =>
      this.hide('instructions')
    )
  }

  private show(id: string) {
    this.el(id).style.display =
      id === 'hud' || id === 'instructions' ? 'block' : 'flex'
  }

  private hide(id: string) {
    this.el(id).style.display = 'none'
  }

  init() {
    if (!getUsername()) {
      this.show('username-modal')
      ;(this.el('username-input') as HTMLInputElement).focus()
    } else {
      this.showMainMenu()
    }
  }

  showMainMenu() {
    this.show('main-menu')
    this.el('welcome-text').textContent = `Welcome, ${getUsername() || 'LandrX'}!`
  }

  showHUD(mode: GameMode) {
    this.show('hud')
    this.modeEl.textContent = mode.toUpperCase()
    this.usernameEl.textContent = getUsername() || 'LandrX'
    this.updateScore(0)
  }

  updateScore(score: number) {
    this.scoreEl.textContent = `Score: ${score}`
  }

  showFeedback(
    msg: string,
    type: 'success' | 'warning' | 'error' = 'success'
  ) {
    this.feedbackEl.textContent = msg
    this.feedbackEl.className = `fb-${type}`
    this.feedbackEl.style.opacity = '1'
    setTimeout(() => {
      this.feedbackEl.style.opacity = '0'
    }, 1800)
  }

  showLeaderboard() {
    this.show('leaderboard-panel')
    const scores = getScores()
    const body = this.el('lb-body')

    if (scores.length === 0) {
      body.innerHTML =
        '<tr><td colspan="3" style="text-align:center;padding:20px">No scores yet</td></tr>'
    } else {
      body.innerHTML = scores
        .slice(0, 20)
        .map(
          (s: ScoreEntry, i: number) =>
            `<tr${s.name === getUsername() ? ' class="hl"' : ''}><td>${i + 1}</td><td>${s.name}</td><td>${s.score}</td></tr>`
        )
        .join('')
    }

    this.el('personal-best').textContent = `Your best: ${getPersonalBest()}`
  }

  showGameOver(score: number) {
    this.hide('hud')
    this.show('gameover-panel')
    this.el('final-score').textContent = `Score: ${score}`
    this.el('final-best').textContent = `Personal Best: ${getPersonalBest()}`
  }

  showInstructions() {
    this.show('instructions')
  }
}
