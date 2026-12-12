import type { CellPoint } from '../contracts'
import type { MovementInput } from './entities'

export interface InputCallbacks {
  clientToCell(clientX: number, clientY: number): CellPoint | null
  onMoveTo(cell: CellPoint): void
  onSpaceSpell(): void
}

export interface InputController {
  readMovement(out: MovementInput): void
  destroy(): void
}

function isEditableElement(el: EventTarget | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false
  const tag = el.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true
  }
  if (el.isContentEditable) {
    return true
  }
  return el.closest('[contenteditable="true"], [contenteditable=""]') !== null
}

function isFocusInEditableField(eventTarget: EventTarget | null): boolean {
  return isEditableElement(document.activeElement) || isEditableElement(eventTarget)
}

export function createInputController(
  canvas: HTMLCanvasElement,
  callbacks: InputCallbacks,
): InputController {
  let up = false
  let down = false
  let left = false
  let right = false

  const clearKeys = (): void => {
    up = false
    down = false
    left = false
    right = false
  }

  const onKeyDown = (e: KeyboardEvent): void => {
    if (isFocusInEditableField(e.target)) {
      clearKeys()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) {
      return
    }

    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        up = true
        if (e.code === 'ArrowUp') e.preventDefault()
        break
      case 'ArrowDown':
      case 'KeyS':
        down = true
        if (e.code === 'ArrowDown') e.preventDefault()
        break
      case 'ArrowLeft':
      case 'KeyA':
        left = true
        if (e.code === 'ArrowLeft') e.preventDefault()
        break
      case 'ArrowRight':
      case 'KeyD':
        right = true
        if (e.code === 'ArrowRight') e.preventDefault()
        break
      case 'Space':
        e.preventDefault()
        callbacks.onSpaceSpell()
        break
      default:
        if (e.key === ' ') {
          e.preventDefault()
          callbacks.onSpaceSpell()
        }
        break
    }
  }

  const onKeyUp = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        up = false
        break
      case 'ArrowDown':
      case 'KeyS':
        down = false
        break
      case 'ArrowLeft':
      case 'KeyA':
        left = false
        break
      case 'ArrowRight':
      case 'KeyD':
        right = false
        break
    }
  }

  const onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const cell = callbacks.clientToCell(e.clientX, e.clientY)
    if (!cell) return

    // Release focus from any form input/button when user clicks directly on the world canvas
    if (document.activeElement instanceof HTMLElement && document.activeElement !== canvas) {
      document.activeElement.blur()
    }
    callbacks.onMoveTo(cell)
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', clearKeys)
  canvas.addEventListener('pointerdown', onPointerDown)

  return {
    readMovement(out: MovementInput): void {
      if (isEditableElement(document.activeElement)) {
        clearKeys()
      }
      out.dx = (right ? 1 : 0) - (left ? 1 : 0)
      out.dy = (down ? 1 : 0) - (up ? 1 : 0)
    },
    destroy(): void {
      clearKeys()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
      canvas.removeEventListener('pointerdown', onPointerDown)
    },
  }
}
