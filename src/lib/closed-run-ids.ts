/** Fixed-memory replay filter for terminal mission IDs (false positives only). */
export class ClosedRunIds {
  private readonly bits = new Uint32Array(1 << 15)
  private readonly bitCount = this.bits.length * 32

  add(value: string): void {
    for (const index of this.indices(value)) this.bits[index >>> 5] |= 1 << (index & 31)
  }

  has(value: string): boolean {
    return this.indices(value).every((index) => (this.bits[index >>> 5] & (1 << (index & 31))) !== 0)
  }

  private indices(value: string): number[] {
    let first = 2166136261
    let second = 0x9e3779b9
    for (let i = 0; i < value.length; i++) {
      const code = value.charCodeAt(i)
      first = Math.imul(first ^ code, 16777619) >>> 0
      second = Math.imul(second ^ code, 2246822519) >>> 0
    }
    first >>>= 0
    second = (second | 1) >>> 0
    return [0, 1, 2, 3].map((round) => (first + (Math.imul(round, second) >>> 0)) % this.bitCount)
  }
}
