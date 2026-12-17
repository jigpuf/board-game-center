import { describe, expect, it } from 'vitest'
import { COLORS, TILE_INK } from '../../../board-game-center/games/qwirkle/logic.ts'

function channel(hex: string, shift: number): number {
  const value = parseInt(hex.slice(1 + shift, 3 + shift), 16) / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function linear(hex: string): [number, number, number] {
  return [channel(hex, 0), channel(hex, 2), channel(hex, 4)]
}

function lightness(rgb: [number, number, number]): number {
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
}

function apply(matrix: number[][], rgb: [number, number, number]): [number, number, number] {
  return [0, 1, 2].map((row) => {
    const value = matrix[row]![0]! * rgb[0] + matrix[row]![1]! * rgb[1] + matrix[row]![2]! * rgb[2]
    return Math.min(1, Math.max(0, value))
  }) as [number, number, number]
}

const PROTANOPIA = [
  [0.152286, 1.052583, -0.204868],
  [0.114503, 0.786281, 0.099216],
  [-0.003882, -0.048116, 1.051998],
]

const DEUTERANOPIA = [
  [0.367322, 0.860646, -0.227968],
  [0.280085, 0.672501, 0.047413],
  [-0.01182, 0.04294, 0.968881],
]

function gaps(transform: (rgb: [number, number, number]) => [number, number, number]): number {
  const names = ['red', 'orange', 'yellow', 'green'] as const
  const values = names.map((name) => lightness(transform(linear(TILE_INK[name])))).sort((a, b) => a - b)
  let min = Infinity
  for (let index = 1; index < values.length; index++) min = Math.min(min, values[index]! - values[index - 1]!)
  return min
}

describe('qwirkle colors', () => {
  it('keeps yellow, orange, red, and green apart by lightness, including simulated red-green vision', () => {
    expect(TILE_INK.yellow).toBe('#FFE135')
    expect(TILE_INK.orange).toBe('#F2611D')
    expect(new Set(COLORS.map((color) => TILE_INK[color])).size).toBe(6)
    expect(gaps((rgb) => rgb)).toBeGreaterThan(0.12)
    expect(gaps((rgb) => apply(PROTANOPIA, rgb))).toBeGreaterThan(0.12)
    expect(gaps((rgb) => apply(DEUTERANOPIA, rgb))).toBeGreaterThan(0.12)
  })
})
