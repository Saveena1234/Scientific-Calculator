import { describe, it, expect } from 'vitest'
import { evaluate, fmt } from './core'
import { convertUnit, parseBase } from './misc'
const ok = (e: string, a: 'DEG' | 'RAD' = 'DEG') => { const r: any = evaluate(e, a); return r.ok ? r.text : 'ERR:' + r.error }
describe('scientific', () => {
  it('precision', () => { expect(ok('0.1+0.2')).toBe('0.3') })
  it('precedence', () => { expect(ok('2+3*4^2')).toBe('50'); expect(ok('-(2+3)*(4-(1+1))')).toBe('-10') })
  it('DEG/RAD', () => {
    expect(ok('sin(30)')).toBe('0.5'); expect(ok('sin(180)')).toBe('0'); expect(ok('cos(90)')).toBe('0')
    expect(ok('sin(pi/2)', 'RAD')).toBe('1'); expect(ok('atan(1)')).toBe('45')
  })
  it('domain errors', () => {
    for (const e of ['1/0', 'log(-1)', 'log(0)', 'sqrt(-1)', 'asin(2)', 'tan(90)', '2+', '(1+2']) expect(ok(e)).toMatch(/^ERR:/)
  })
  it('functions', () => {
    expect(ok('5!')).toBe('120'); expect(ok('combinations(5,2)')).toBe('10'); expect(ok('permutations(5,2)')).toBe('20')
    expect(ok('gcd(12,18)')).toBe('6'); expect(ok('lcm(4,6)')).toBe('12'); expect(ok('log(1000)')).toBe('3')
    expect(ok('ln(e)')).toBe('1'); expect(ok('10 mod 3')).toBe('1'); expect(ok('50%')).toBe('0.5'); expect(ok('cbrt(27)')).toBe('3')
  })
  it('rejects assignment', () => { expect(ok('x=5')).toMatch(/^ERR:/) })
  it('formats', () => { expect(fmt(1e21)).toBe('1e+21') })
})
describe('units & bases', () => {
  it('temperature', () => { expect(convertUnit('Temperature', 212, '°F', '°C')).toBeCloseTo(100, 10); expect(convertUnit('Temperature', 0, '°C', 'K')).toBeCloseTo(273.15, 10) })
  it('length', () => { expect(convertUnit('Length', 1, 'mi', 'km')).toBeCloseTo(1.609344, 9) })
  it('bases', () => { expect(parseBase('FF', 16)).toBe(255n); expect(parseBase('1010', 2)).toBe(10n); expect(() => parseBase('9', 8)).toThrow() })
})
