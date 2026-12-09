// Pure math core: no React. Uses math.js parser (no eval / Function on user input).
import { create, all } from 'mathjs'
export const M: any = create(all, {})
export type Angle = 'DEG' | 'RAD'
export type Res = { ok: true; text: string; value: any } | { ok: false; error: string }

export const fmt = (v: any, p = 14): string => {
  try { return M.format(v, { notation: 'auto', precision: p, lowerExp: -6, upperExp: 15 }) } catch { return String(v) }
}
const err = (error: string): Res => ({ ok: false, error })

// Normalise display symbols. NOTE: "n%" is treated as n/100 (documented in Help); use `mod` for modulo.
export const pre = (s: string) =>
  s.replace(/×|·/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi')
   .replace(/√(\d+\.?\d*|\()/g, (_, a) => (a === '(' ? 'sqrt(' : `sqrt(${a})`))
   .replace(/(\d+\.?\d*)%/g, '($1/100)')

// Angle-aware trig. Exact results at multiples of 90° in DEG mode (sin 180° = 0, not 1.2e-16).
export const trig = (a: Angle) => {
  const k = a === 'DEG' ? Math.PI / 180 : 1
  const real = (x: any) => { if (typeof x !== 'number') throw new Error('Trig functions need real numbers'); return x }
  const red = (x: number) => ((x % 360) + 360) % 360
  const dom = (x: number) => { if (Math.abs(x) > 1) throw new Error('Domain error: input must be between -1 and 1'); return x }
  return {
    sin: (x: any) => { x = real(x); if (a === 'DEG') { const r = red(x); if (r % 180 === 0) return 0; if (r === 90) return 1; if (r === 270) return -1 } return Math.sin(x * k) },
    cos: (x: any) => { x = real(x); if (a === 'DEG') { const r = red(x); if (r % 180 === 90) return 0; if (r === 0) return 1; if (r === 180) return -1 } return Math.cos(x * k) },
    tan: (x: any) => {
      x = real(x)
      if (a === 'DEG') { const r = red(x) % 180; if (r === 90) throw new Error('tan is undefined at this angle'); if (r === 0) return 0 }
      else if (Math.abs(Math.cos(x)) < 1e-15) throw new Error('tan is undefined at this angle')
      return Math.tan(x * k)
    },
    asin: (x: any) => Math.asin(dom(real(x))) / k,
    acos: (x: any) => Math.acos(dom(real(x))) / k,
    atan: (x: any) => Math.atan(real(x)) / k,
  }
}

function check(v: any, p: number): Res {
  const t = M.typeOf(v)
  if (t === 'Complex') { if (v.im !== 0) return err('Result is complex. Use the Complex Numbers tool.'); v = v.re }
  if (typeof v === 'number') {
    if (Number.isNaN(v)) return err('Undefined result')
    if (!Number.isFinite(v)) return err('Division by zero or overflow')
  } else if (v === undefined || typeof v === 'function') return err('Incomplete expression')
  return { ok: true, text: fmt(v, p), value: v }
}

export function evaluate(expr: string, angle: Angle = 'DEG', precision = 14, ans: any = 0): Res {
  if (!expr.trim()) return err('Enter an expression')
  if (expr.length > 500) return err('Expression too long')
  try {
    const node = M.parse(pre(expr))
    let bad = false
    node.traverse((n: any) => { if (n.type === 'AssignmentNode' || n.type === 'FunctionAssignmentNode') bad = true })
    if (bad) return err('Assignments are not allowed')
    const scope = {
      ...trig(angle), ans,
      ln: (x: any) => M.log(x),
      log: (x: any, b?: any) => (b === undefined ? M.log10(x) : M.log(x) / M.log(b)),
    }
    return check(node.evaluate(scope), precision)
  } catch (e: any) { return err(String(e.message || e).replace(/\s*\(char \d+\)/, '')) }
}
