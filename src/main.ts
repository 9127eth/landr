import './style.css'
import { Game } from './game'

const canvas = document.getElementById('scene') as HTMLCanvasElement
const game = new Game(canvas)

function animate() {
  requestAnimationFrame(animate)
  game.update()
}

animate()
