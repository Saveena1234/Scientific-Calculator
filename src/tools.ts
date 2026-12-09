// Tool registry: drives sidebar, search, routing. Each form tool = fields + pure run().
import { M, fmt, pre, trig } from './engine/core'
import { parseBase } from './engine/misc'

export type Field = { key: string; label: string; type?: 'text' | 'textarea' | 'select'; options?: string[]; def?: string; hint?: string }
export type Out = { rows: [string, string][]; kind: 'formula' | 'symbolic' | 'numerical'; steps?: string[]; note?: string }
export type Tool = { id: string; name: string; cat: string; desc: string; keywords: string; fields?: Field[]; run?: (v: Record<string, string>) => Out; custom?: 'calc' | 'graph' | 'units' }
type V = Record<string, string>

const f = (x: number, p = 12) => fmt(x, p)
const num = (v: V, k: string) => { const s = (v[k] ?? '').trim(); const x = Number(s); if (s === '' || !isFinite(x)) throw new Error(`${k}: enter a valid number`); return x }
const out = (rows: [string, string][], kind: Out['kind'] = 'formula', e: Partial<Out> = {}): Out => ({ rows, kind, ...e })
const T = (id: string, name: string, cat: string, desc: string, keywords: string, fields: Field[], run: Tool['run']): Tool => ({ id, name, cat, desc, keywords, fields, run })
const fx = (key: string, label: string, def = '', hint = ''): Field => ({ key, label, def, hint })

const nums = (s: string) => { const a = s.split(/[\s,;]+/).filter(Boolean).map(Number); if (a.some(x => !isFinite(x))) throw new Error('Input contains a non-numeric value'); return a }
const mat = (s: string) => {
  const r = s.trim().split(/;|\n/).map(x => x.trim()).filter(Boolean).map(x => x.split(/[\s,]+/).map(Number))
  if (!r.length) throw new Error('Matrix is empty')
  if (r.some(x => x.length !== r[0].length || x.some(y => !isFinite(y)))) throw new Error('Rows must have equal length and numeric entries')
  return r
}
const showM = (m: number[][]) => m.map(r => r.map(x => f(x, 10)).join('  ')).join('\n')
const rank = (m: number[][]) => {
  const a = m.map(r => [...r]); let rk = 0
  for (let c = 0; c < a[0].length && rk < a.length; c++) {
    let p = rk; for (let i = rk + 1; i < a.length; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i
    if (Math.abs(a[p][c]) < 1e-10) continue
    ;[a[rk], a[p]] = [a[p], a[rk]]
    for (let i = rk + 1; i < a.length; i++) { const k = a[i][c] / a[rk][c]; for (let j = c; j < a[0].length; j++) a[i][j] -= k * a[rk][j] }
    rk++
  }
  return rk
}
const sq = (m: number[][], what: string) => { if (m.length !== m[0].length) throw new Error(`${what} needs a square matrix (got ${m.length}×${m[0].length})`) }

const fnOf = (expr: string, vr: string) => {
  const c = M.compile(pre(expr.replace(/^\s*y\s*=/i, ''))); const sc: any = { ...trig('RAD') }
  return (x: number) => { sc[vr] = x; const y = c.evaluate(sc); if (typeof y !== 'number' || !isFinite(y)) throw new Error(`f(${f(x)}) is undefined or not real`); return y }
}

// ---- Engineering formula helper ----
const eng = (id: string, name: string, cat: string, formula: string, kw: string, fl: [string, string][], fn: (n: number[]) => [string, number, string][]) =>
  T(id, name, cat, `Formula: ${formula}`, kw, fl.map(([k, l]) => fx(k, l)), v => {
    const n = fl.map(([k]) => num(v, k))
    return out(fn(n).map(([l, x, u]) => [l, `${f(x)} ${u}`] as [string, string]), 'formula', { steps: [`Formula: ${formula}`, ...fl.map(([, l], i) => `${l} = ${n[i]}`)], note: 'Idealised textbook model; not a design standard.' })
  })
const nz = (x: number, w: string) => { if (x === 0) throw new Error(`${w} must not be zero`); return x }
const G = 9.80665
const big = (n: number, k: number, perm: boolean) => { let r = 1n; for (let i = 0; i < k; i++) r = perm ? r * BigInt(n - i) : (r * BigInt(n - k + 1 + i)) / BigInt(i + 1); return r }
const lnf = (n: number) => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s }
const pmf = (n: number, k: number, p: number) => p === 0 ? +(k === 0) : p === 1 ? +(k === n) : Math.exp(lnf(n) - lnf(k) - lnf(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p))
const int = (v: V, k: string, max = 1000) => { const x = num(v, k); if (!Number.isInteger(x) || x < 0 || x > max) throw new Error(`${k} must be an integer from 0 to ${max}`); return x }

export const TOOLS: Tool[] = [
  { id: 'calculator', name: 'Scientific Calculator', cat: 'Calculator', desc: 'Arithmetic, trig, logs, powers, factorial, nCr/nPr, memory.', keywords: 'scientific basic arithmetic sin cos tan log factorial percent memory', custom: 'calc' },
  { id: 'graph', name: 'Graphing', cat: 'Calculator', desc: 'Plot multiple functions; pan, zoom, trace.', keywords: 'graph plot function curve y= zoom', custom: 'graph' },

  T('quadratic', 'Quadratic equation', 'Algebra', 'Solve ax² + bx + c = 0 (real or complex roots).', 'quadratic roots discriminant polynomial', [fx('a', 'a', '1'), fx('b', 'b', '-3'), fx('c', 'c', '2')], v => {
    const a = num(v, 'a'), b = num(v, 'b'), c = num(v, 'c'); if (a === 0) throw new Error('a must be non-zero (otherwise use Linear equation)')
    const D = b * b - 4 * a * c; const steps = [`Equation: ${a}x² + ${b}x + ${c} = 0`, `Discriminant D = b² − 4ac = ${f(D)}`]
    if (D > 0) { const s = Math.sqrt(D); const r1 = (-b + s) / (2 * a), r2 = (-b - s) / (2 * a); steps.push('D > 0: two real roots x = (−b ± √D) / 2a'); return out([['x₁', f(r1)], ['x₂', f(r2)], ['D', f(D)]], 'formula', { steps }) }
    if (D === 0) { steps.push('D = 0: one repeated root x = −b / 2a'); return out([['x', f(-b / (2 * a))], ['D', '0']], 'formula', { steps }) }
    const re = -b / (2 * a), im = Math.sqrt(-D) / (2 * Math.abs(a)); steps.push('D < 0: complex conjugate roots x = (−b ± i√−D) / 2a')
    return out([['x₁', `${f(re)} + ${f(im)}i`], ['x₂', `${f(re)} − ${f(im)}i`], ['D', f(D)]], 'formula', { steps })
  }),
  T('linear', 'Linear equation', 'Algebra', 'Solve ax + b = c.', 'linear equation solve x', [fx('a', 'a', '2'), fx('b', 'b', '3'), fx('c', 'c', '11')], v => {
    const a = num(v, 'a'), b = num(v, 'b'), c = num(v, 'c')
    if (a === 0) throw new Error(b === c ? 'Infinitely many solutions (0 = 0)' : 'No solution (contradiction)')
    return out([['x', f((c - b) / a)]], 'formula', { steps: [`${a}x + ${b} = ${c}`, `${a}x = ${c} − ${b}`, `x = ${f(c - b)} / ${a}`] })
  }),
  T('system', 'Simultaneous equations', 'Algebra', 'Solve A·x = b. Rows separated by ; or new lines.', 'simultaneous linear system equations lusolve', [{ key: 'A', label: 'Matrix A', type: 'textarea', def: '2 1; 1 3', hint: 'e.g. 2 1; 1 3' }, fx('b', 'Vector b', '5 10', 'space separated')], v => {
    const A = mat(v.A); sq(A, 'System'); const b = nums(v.b); if (b.length !== A.length) throw new Error('b must have one entry per row of A')
    const d = M.det(A); if (Math.abs(d) < 1e-12) throw new Error('Singular system: no unique solution')
    const s: any = M.lusolve(A, b.map(x => [x])); const arr = (s.toArray ? s.toArray() : s).map((r: any) => r[0])
    return out(arr.map((x: number, i: number) => [`x${i + 1}`, f(x)] as [string, string]), 'numerical', { steps: [`det(A) = ${f(d, 10)} ≠ 0, unique solution`, 'Solved by LU decomposition'] })
  }),
  T('polyeval', 'Evaluate expression f(x)', 'Algebra', 'Evaluate any expression/polynomial at x (radians for trig).', 'polynomial evaluate expression substitute', [fx('expr', 'f(x)', 'x^3 - 2x'), fx('x', 'x', '2')], v => {
    const y = fnOf(v.expr, 'x')(num(v, 'x')); return out([['f(x)', f(y)]], 'formula')
  }),

  T('derivative', 'Derivative', 'Calculus', 'Symbolic derivative (math.js rules) plus numerical value at a point.', 'derivative differentiate diff slope', [fx('expr', 'f(x)', 'x^3 + sin(x)'), fx('x', 'Evaluate at x (optional)', '1')], v => {
    const rows: [string, string][] = []
    try { rows.push(['f′(x) symbolic', M.simplify(M.derivative(pre(v.expr), 'x')).toString()]) } catch { rows.push(['f′(x) symbolic', 'Not supported for this expression']) }
    if (v.x.trim()) { const g = fnOf(v.expr, 'x'), x = num(v, 'x'), h = 1e-3 * Math.max(1, Math.abs(x)); rows.push([`f′(${x}) numerical`, f((-g(x + 2 * h) + 8 * g(x + h) - 8 * g(x - h) + g(x - 2 * h)) / (12 * h), 8)]) }
    return out(rows, 'symbolic', { note: 'Symbolic row is exact; the numerical row is a 5-point finite-difference approximation. Trig in radians. Step-by-step working is not available.' })
  }),
  T('integral', 'Definite integral', 'Calculus', 'Numerical integration (Simpson) with error estimate. Indefinite integrals need a symbolic engine and are not supported.', 'integral integrate area simpson definite', [fx('expr', 'f(x)', 'sin(x)'), fx('a', 'Lower bound a', '0'), fx('b', 'Upper bound b', '3.14159265358979'), fx('n', 'Subintervals (even)', '2000')], v => {
    const g = fnOf(v.expr, 'x'), a = num(v, 'a'), b = num(v, 'b'); let n = num(v, 'n'); if (n < 2 || n > 1e6) throw new Error('n must be between 2 and 1,000,000'); n = 2 * Math.round(n / 2)
    const S = (m: number) => { const h = (b - a) / m; let s = g(a) + g(b); for (let i = 1; i < m; i++) s += g(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3 }
    const I = S(n); return out([['∫ f dx ≈', f(I, 10)], ['Estimated error', fmt(Math.abs(I - S(n / 2)) / 15, 3)]], 'numerical', { note: 'Numerical approximation, trig in radians. The integrand must be finite on [a, b].' })
  }),
  T('root', 'Root finding', 'Calculus', 'Find f(x) = 0 on [a, b] by bisection (needs a sign change).', 'root zero solve bisection numerical', [fx('expr', 'f(x)', 'x^3 - 2x - 5'), fx('a', 'a', '2'), fx('b', 'b', '3')], v => {
    const g = fnOf(v.expr, 'x'); let a = num(v, 'a'), b = num(v, 'b'), fa = g(a); const fb = g(b)
    if (fa * fb > 0) throw new Error('f(a) and f(b) have the same sign: no bracketed root')
    let i = 0; for (; i < 200 && Math.abs(b - a) > 1e-14 * Math.max(1, Math.abs(a)); i++) { const m = (a + b) / 2, fm = g(m); if (fm === 0) { a = b = m; break } if (fa * fm < 0) b = m; else { a = m; fa = fm } }
    const r = (a + b) / 2; return out([['Root ≈', f(r, 12)], ['f(root)', fmt(g(r), 3)], ['Iterations', String(i)]], 'numerical', { note: 'Numerical approximation (radians).' })
  }),

  T('stats', 'Descriptive statistics', 'Statistics', 'Mean, median, mode, spread, quartiles, percentile, frequency table; add y for regression/correlation.', 'standard deviation variance mean median mode quartile percentile regression correlation covariance frequency', [{ key: 'x', label: 'Data x', type: 'textarea', def: '2 4 4 4 5 5 7 9', hint: 'Paste numbers separated by spaces, commas or lines' }, { key: 'y', label: 'Data y (optional)', type: 'textarea', hint: 'Same length as x' }, fx('p', 'Percentile (0–100)', '90')], v => {
    const x = nums(v.x); if (!x.length) throw new Error('Dataset is empty'); const n = x.length
    const cnt = new Map<number, number>(); x.forEach(a => cnt.set(a, (cnt.get(a) || 0) + 1)); const mx = Math.max(...cnt.values())
    const modes = mx === 1 && n > 1 ? 'No mode' : [...cnt].filter(([, c]) => c === mx).map(([a]) => a).sort((a, b) => a - b).join(', ')
    const q = (p: number) => M.quantileSeq(x, p) as number; const p = num(v, 'p'); if (p < 0 || p > 100) throw new Error('Percentile must be 0–100')
    const rows: [string, string][] = [['Count', String(n)], ['Sum', f(M.sum(x))], ['Mean', f(M.mean(x))], ['Median', f(M.median(x))], ['Mode', modes], ['Min / Max', `${f(Math.min(...x))} / ${f(Math.max(...x))}`], ['Range', f(Math.max(...x) - Math.min(...x))],
      ['Variance (population)', f(M.variance(x, 'uncorrected'))], ['Std dev (population)', f(M.std(x, 'uncorrected'))], ['Variance (sample)', n > 1 ? f(M.variance(x)) : 'n/a (n=1)'], ['Std dev (sample)', n > 1 ? f(M.std(x)) : 'n/a (n=1)'],
      ['Q1 / Q2 / Q3', `${f(q(0.25))} / ${f(q(0.5))} / ${f(q(0.75))}`], ['IQR', f(q(0.75) - q(0.25))], [`Percentile ${p}`, f(q(p / 100))]]
    const ft = [...cnt].sort((a, b) => a[0] - b[0]).slice(0, 40).map(([a, c]) => `${f(a)}: ${c} (${f((100 * c) / n, 4)}%)`).join('\n'); rows.push(['Frequency table', ft])
    if (v.y.trim()) {
      const y = nums(v.y); if (y.length !== n) throw new Error(`x and y must have equal length (${n} vs ${y.length})`); if (n < 2) throw new Error('Need at least 2 points')
      const mxm = M.mean(x), mym = M.mean(y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mxm) * (y[i] - mym); sxx += (x[i] - mxm) ** 2; syy += (y[i] - mym) ** 2 }
      if (sxx === 0) throw new Error('x has zero variance: regression undefined')
      const m = sxy / sxx, c = mym - m * mxm; rows.push(['Covariance (sample)', f(sxy / (n - 1))], ['Correlation r', syy === 0 ? 'undefined (y constant)' : f(sxy / Math.sqrt(sxx * syy))], ['Regression', `y = ${f(m, 10)}x + ${f(c, 10)}`], ['R²', syy === 0 ? 'undefined' : f((sxy * sxy) / (sxx * syy))])
    }
    return out(rows, 'formula', { note: 'Quartiles use math.js quantileSeq (linear interpolation).' })
  }),
  T('probability', 'Combinatorics', 'Probability', 'Exact factorial, nPr and nCr using big integers (n ≤ 1000).', 'permutations combinations factorial nCr nPr', [fx('n', 'n', '10'), fx('k', 'k (ignored for factorial)', '3'), { key: 'op', label: 'Operation', type: 'select', options: ['nCr', 'nPr', 'n!'] }], v => {
    const n = int(v, 'n'); if (v.op === 'n!') { let r = 1n; for (let i = 2; i <= n; i++) r *= BigInt(i); return out([['n!', r.toString()]], 'formula') }
    const k = int(v, 'k'); if (k > n) throw new Error('k must not exceed n'); return out([[v.op, big(n, k, v.op === 'nPr').toString()]], 'formula', { steps: [v.op === 'nCr' ? 'nCr = n! / (k!(n−k)!)' : 'nPr = n! / (n−k)!'] })
  }),
  T('binomial', 'Binomial probability', 'Probability', 'X ~ Binomial(n, p): P(X = k), P(X ≤ k), P(X ≥ k). Assumes independent identical trials, 0 ≤ p ≤ 1.', 'binomial distribution probability trials', [fx('n', 'Trials n', '10'), fx('p', 'Success probability p', '0.5'), fx('k', 'Successes k', '5')], v => {
    const n = int(v, 'n'), k = int(v, 'k'), p = num(v, 'p'); if (p < 0 || p > 1) throw new Error('p must be between 0 and 1'); if (k > n) throw new Error('k must not exceed n')
    let le = 0; for (let i = 0; i <= k; i++) le += pmf(n, i, p); const eq = pmf(n, k, p)
    return out([['P(X = k)', f(eq, 10)], ['P(X ≤ k)', f(Math.min(1, le), 10)], ['P(X ≥ k)', f(Math.max(0, 1 - le + eq), 10)], ['Mean', f(n * p)], ['Variance', f(n * p * (1 - p))]], 'formula', { steps: ['P(X=k) = C(n,k) pᵏ (1−p)ⁿ⁻ᵏ'] })
  }),

  T('matrix', 'Matrix operations', 'Linear Algebra', 'Add, subtract, multiply, transpose, determinant, inverse, rank, trace, identity.', 'matrix inverse determinant transpose rank trace identity multiply', [{ key: 'A', label: 'Matrix A', type: 'textarea', def: '1 2; 3 4', hint: 'Rows separated by ; or new lines' }, { key: 'B', label: 'Matrix B (for A+B, A−B, A×B)', type: 'textarea', def: '5 6; 7 8' }, fx('k', 'Scalar k / identity size n', '2'), { key: 'op', label: 'Operation', type: 'select', options: ['A + B', 'A − B', 'A × B', 'k × A', 'Transpose A', 'Determinant A', 'Inverse A', 'Rank A', 'Trace A', 'Identity (n×n)'] }], v => {
    if (v.op === 'Identity (n×n)') { const n = int(v, 'k', 50); if (n < 1) throw new Error('n must be ≥ 1'); return out([['I', showM(M.identity(n).toArray())]], 'formula') }
    const A = mat(v.A); const two = ['A + B', 'A − B', 'A × B'].includes(v.op); const B = two ? mat(v.B) : [[0]]
    if (v.op !== 'A × B' && two && (A.length !== B.length || A[0].length !== B[0].length)) throw new Error(`Dimension mismatch: ${A.length}×${A[0].length} vs ${B.length}×${B[0].length}`)
    switch (v.op) {
      case 'A + B': return out([['A + B', showM(M.add(A, B))]], 'formula')
      case 'A − B': return out([['A − B', showM(M.subtract(A, B))]], 'formula')
      case 'A × B': if (A[0].length !== B.length) throw new Error(`Cannot multiply ${A.length}×${A[0].length} by ${B.length}×${B[0].length}`); return out([['A × B', showM(M.multiply(A, B))]], 'formula')
      case 'k × A': return out([['k × A', showM(M.multiply(num(v, 'k'), A))]], 'formula')
      case 'Transpose A': return out([['Aᵀ', showM(M.transpose(A))]], 'formula')
      case 'Determinant A': sq(A, 'Determinant'); return out([['det(A)', f(M.det(A), 12)]], 'numerical', { note: 'Floating-point value.' })
      case 'Inverse A': { sq(A, 'Inverse'); const d = M.det(A); if (Math.abs(d) < 1e-12) throw new Error('Matrix is singular (det ≈ 0): no inverse'); return out([['A⁻¹', showM(M.inv(A))], ['det(A)', f(d)]], 'numerical') }
      case 'Rank A': return out([['rank(A)', String(rank(A))]], 'numerical', { note: 'Gaussian elimination, tolerance 1e-10.' })
      default: sq(A, 'Trace'); return out([['trace(A)', f(M.trace(A))]], 'formula')
    }
  }),
  T('vector', 'Vector operations', 'Linear Algebra', 'Add, subtract, magnitude, dot, cross (3D), angle.', 'vector dot cross magnitude angle', [fx('a', 'Vector a', '1 2 3'), fx('b', 'Vector b', '4 5 6'), { key: 'op', label: 'Operation', type: 'select', options: ['a + b', 'a − b', '|a|', 'a · b', 'a × b', 'Angle between'] }], v => {
    const a = nums(v.a); if (!a.length) throw new Error('Vector a is empty'); const b = v.op === '|a|' ? a : nums(v.b)
    if (a.length !== b.length) throw new Error('Vectors must have the same dimension')
    const dot = a.reduce((s, x, i) => s + x * b[i], 0), na = Math.hypot(...a), nb = Math.hypot(...b)
    switch (v.op) {
      case 'a + b': return out([['a + b', a.map((x, i) => f(x + b[i])).join(', ')]], 'formula')
      case 'a − b': return out([['a − b', a.map((x, i) => f(x - b[i])).join(', ')]], 'formula')
      case '|a|': return out([['|a|', f(na)]], 'formula')
      case 'a · b': return out([['a · b', f(dot)]], 'formula')
      case 'a × b': if (a.length !== 3) throw new Error('Cross product needs 3D vectors'); return out([['a × b', [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map(x => f(x)).join(', ')]], 'formula')
      default: if (!na || !nb) throw new Error('Angle undefined for a zero vector'); { const t = Math.acos(Math.max(-1, Math.min(1, dot / (na * nb)))); return out([['θ (degrees)', f((t * 180) / Math.PI)], ['θ (radians)', f(t)]], 'numerical') }
    }
  }),
  T('complex', 'Complex numbers', 'Linear Algebra', 'Arithmetic, modulus, argument, conjugate, polar/rectangular forms. Enter like 3+4i.', 'complex number modulus argument conjugate polar rectangular imaginary', [fx('a', 'z₁', '3+4i'), fx('b', 'z₂ (for + − × ÷)', '1-2i'), { key: 'op', label: 'Operation', type: 'select', options: ['z₁ + z₂', 'z₁ − z₂', 'z₁ × z₂', 'z₁ ÷ z₂', 'Analyse z₁'] }], v => {
    let a: any, b: any; try { a = M.complex(v.a.trim()) } catch { throw new Error('z₁ is not a valid complex number') }
    let z = a; if (v.op !== 'Analyse z₁') { try { b = M.complex(v.b.trim()) } catch { throw new Error('z₂ is not a valid complex number') }
      if (v.op === 'z₁ ÷ z₂' && b.re === 0 && b.im === 0) throw new Error('Division by zero'); z = v.op === 'z₁ + z₂' ? M.add(a, b) : v.op === 'z₁ − z₂' ? M.subtract(a, b) : v.op === 'z₁ × z₂' ? M.multiply(a, b) : M.divide(a, b) }
    const r = M.abs(z), th = M.arg(z); return out([['Rectangular', fmt(z, 12)], ['Modulus', f(r)], ['Argument (rad)', f(th)], ['Argument (deg)', f((th * 180) / Math.PI)], ['Polar', `${f(r, 10)} ∠ ${f((th * 180) / Math.PI, 10)}°`], ['Conjugate', fmt(M.conj(z), 12)]], 'formula')
  }),

  T('ohm', "Ohm's law", 'Engineering', 'V = I·R. Fill exactly two fields; the third is calculated.', 'ohm law voltage current resistance electrical', [fx('V', 'Voltage V (volts)'), fx('I', 'Current I (amps)'), fx('R', 'Resistance R (ohms)')], v => {
    const g = (k: string) => (v[k] ?? '').trim() === '' ? null : num(v, k); const V = g('V'), I = g('I'), R = g('R'); const c = [V, I, R].filter(x => x !== null).length; if (c !== 2) throw new Error('Fill exactly two of V, I, R')
    if (V === null) return out([['V', `${f(I! * R!)} V`]], 'formula', { steps: ['V = I × R'] })
    if (I === null) return out([['I', `${f(V / nz(R!, 'R'))} A`]], 'formula', { steps: ['I = V / R'] })
    return out([['R', `${f(V / nz(I, 'I'))} Ω`]], 'formula', { steps: ['R = V / I'] })
  }),
  T('resistors', 'Series & parallel resistance', 'Engineering', 'Equivalent resistance of resistors (ohms).', 'series parallel resistance resistor electrical', [fx('r', 'Resistances', '100 220 330', 'space/comma separated, in ohms')], v => {
    const r = nums(v.r); if (r.length < 2 || r.some(x => x < 0)) throw new Error('Enter at least two non-negative resistances')
    const par = r.some(x => x === 0) ? 0 : 1 / r.reduce((s, x) => s + 1 / x, 0); return out([['Series', `${f(r.reduce((s, x) => s + x, 0))} Ω`], ['Parallel', `${f(par)} Ω`]], 'formula', { steps: ['Series: R = R₁ + R₂ + …', 'Parallel: 1/R = 1/R₁ + 1/R₂ + …'] })
  }),
  eng('power', 'Electrical power', 'Engineering', 'P = V·I', 'power watts voltage current electrical', [['V', 'Voltage (V)'], ['I', 'Current (A)']], ([V, I]) => [['Power', V * I, 'W']]),
  eng('elenergy', 'Electrical energy', 'Engineering', 'E = P·t', 'energy kwh watt hour electrical', [['P', 'Power (W)'], ['t', 'Time (h)']], ([P, t]) => [['Energy', P * t, 'Wh'], ['Energy', (P * t) / 1000, 'kWh']]),
  eng('force', 'Force (F = ma)', 'Engineering', 'F = m·a', 'force newton mass acceleration', [['m', 'Mass (kg)'], ['a', 'Acceleration (m/s²)']], ([m, a]) => [['Force', m * a, 'N']]),
  eng('work', 'Work', 'Engineering', 'W = F·d·cos θ', 'work joule force distance', [['F', 'Force (N)'], ['d', 'Distance (m)'], ['th', 'Angle θ (degrees)']], ([F, d, t]) => [['Work', F * d * Math.cos((t * Math.PI) / 180), 'J']]),
  eng('kinetic', 'Kinetic energy', 'Engineering', 'KE = ½·m·v²', 'kinetic energy mass velocity', [['m', 'Mass (kg)'], ['v', 'Speed (m/s)']], ([m, v]) => [['KE', 0.5 * m * v * v, 'J']]),
  eng('potential', 'Potential energy', 'Engineering', 'PE = m·g·h (g = 9.80665 m/s²)', 'potential energy gravity height', [['m', 'Mass (kg)'], ['h', 'Height (m)']], ([m, h]) => [['PE', m * G * h, 'J']]),
  eng('mpower', 'Mechanical power', 'Engineering', 'P = W / t', 'power work time watt', [['W', 'Work (J)'], ['t', 'Time (s)']], ([W, t]) => [['Power', W / nz(t, 't'), 'W']]),
  eng('pressure', 'Pressure', 'Engineering', 'P = F / A', 'pressure force area pascal', [['F', 'Force (N)'], ['A', 'Area (m²)']], ([F, A]) => [['Pressure', F / nz(A, 'A'), 'Pa']]),
  eng('density', 'Density', 'Engineering', 'ρ = m / V', 'density mass volume', [['m', 'Mass (kg)'], ['V', 'Volume (m³)']], ([m, V]) => [['Density', m / nz(V, 'V'), 'kg/m³']]),
  eng('speed', 'Speed', 'Engineering', 'v = d / t', 'speed distance time velocity', [['d', 'Distance (m)'], ['t', 'Time (s)']], ([d, t]) => [['Speed', d / nz(t, 't'), 'm/s'], ['Speed', (d / nz(t, 't')) * 3.6, 'km/h']]),
  eng('accel', 'Acceleration', 'Engineering', 'a = (v − u) / t', 'acceleration velocity change', [['u', 'Initial speed (m/s)'], ['v', 'Final speed (m/s)'], ['t', 'Time (s)']], ([u, v, t]) => [['Acceleration', (v - u) / nz(t, 't'), 'm/s²']]),
  eng('torque', 'Torque', 'Engineering', 'τ = F·r·sin θ', 'torque force radius moment', [['F', 'Force (N)'], ['r', 'Lever arm (m)'], ['th', 'Angle θ (degrees)']], ([F, r, t]) => [['Torque', F * r * Math.sin((t * Math.PI) / 180), 'N·m']]),
  eng('weight', 'Weight', 'Engineering', 'W = m·g (g = 9.80665 m/s²)', 'weight mass gravity', [['m', 'Mass (kg)']], ([m]) => [['Weight', m * G, 'N']]),
  eng('motion', 'Motion (constant acceleration)', 'Engineering', 'v = u + at ; s = ut + ½at²', 'motion kinematics suvat displacement', [['u', 'Initial speed (m/s)'], ['a', 'Acceleration (m/s²)'], ['t', 'Time (s)']], ([u, a, t]) => [['Final speed v', u + a * t, 'm/s'], ['Displacement s', u * t + 0.5 * a * t * t, 'm']]),

  { id: 'units', name: 'Unit Converter', cat: 'Converters', desc: 'Length, area, volume, mass, time, speed, temperature, pressure, energy, power, force, angle, data.', keywords: 'unit convert conversion length mass temperature celsius fahrenheit kelvin', custom: 'units' },
  T('numsys', 'Number systems & bitwise', 'Converters', 'Convert between binary, octal, decimal, hex; AND/OR/XOR/NOT/shift with signed/unsigned views.', 'binary hexadecimal octal decimal bitwise and or xor not shift twos complement bit length', [fx('a', 'Value', '255'), { key: 'base', label: 'Input base', type: 'select', options: ['10', '2', '8', '16'] }, { key: 'w', label: 'Bit width', type: 'select', options: ['8', '16', '32', '64'] }, { key: 'op', label: 'Operation', type: 'select', options: ['Convert', 'AND', 'OR', 'XOR', 'NOT', '<<', '>>'] }, fx('b', 'Second operand / shift count (same base for AND/OR/XOR)', '15')], v => {
    const base = +v.base, w = +v.w; const lo = -(2n ** BigInt(w - 1)), hi = 2n ** BigInt(w) - 1n
    const rd = (s: string) => { const x = parseBase(s, base); if (x < lo || x > hi) throw new Error(`Value does not fit in ${w} bits (range ${lo} to ${hi})`); return BigInt.asUintN(w, x) }
    let u = rd(v.a); const steps: string[] = []
    if (v.op === 'NOT') u = BigInt.asUintN(w, ~u)
    else if (v.op === '<<' || v.op === '>>') { const s = Number(parseBase(v.b, 10)); if (s < 0) throw new Error('Shift count must be ≥ 0'); u = BigInt.asUintN(w, v.op === '<<' ? u << BigInt(s) : u >> BigInt(s)) }
    else if (v.op !== 'Convert') { const b = rd(v.b); u = v.op === 'AND' ? u & b : v.op === 'OR' ? u | b : u ^ b }
    steps.push(`Operands are treated as ${w}-bit two's-complement patterns; results are masked to ${w} bits.`)
    return out([['Binary', u.toString(2).padStart(w, '0')], ['Octal', u.toString(8)], ['Decimal (unsigned)', u.toString()], ['Decimal (signed)', BigInt.asIntN(w, u).toString()], ['Hexadecimal', u.toString(16).toUpperCase()], ['Minimum bit length', String(u === 0n ? 1 : u.toString(2).length)]], 'formula', { steps })
  }),

  T('simple', 'Simple interest', 'Finance', 'I = P·r·t. No taxes or fees included.', 'simple interest finance', [fx('P', 'Principal', '10000'), fx('r', 'Annual rate (%)', '5'), fx('t', 'Years', '3')], v => { const P = num(v, 'P'), r = num(v, 'r'), t = num(v, 't'); return out([['Interest', f((P * r * t) / 100)], ['Total amount', f(P + (P * r * t) / 100)]], 'formula', { steps: ['I = P × r × t', 'A = P + I'] }) }),
  T('compound', 'Compound interest', 'Finance', 'A = P(1 + r/n)^(nt). No taxes or fees included.', 'compound interest finance growth', [fx('P', 'Principal', '10000'), fx('r', 'Annual rate (%)', '5'), fx('n', 'Compounds per year', '12'), fx('t', 'Years', '3')], v => { const P = num(v, 'P'), r = num(v, 'r') / 100, n = num(v, 'n'), t = num(v, 't'); if (n <= 0) throw new Error('n must be > 0'); const A = P * (1 + r / n) ** (n * t); return out([['Final amount', f(A)], ['Interest earned', f(A - P)]], 'formula', { steps: ['A = P(1 + r/n)^(nt)'] }) }),
  T('pct', 'Percentage change', 'Finance', 'Percentage increase/decrease between two values.', 'percentage increase decrease change', [fx('o', 'Old value', '80'), fx('n', 'New value', '100')], v => { const o = num(v, 'o'), n = num(v, 'n'); if (o === 0) throw new Error('Old value must not be zero'); const c = ((n - o) / Math.abs(o)) * 100; return out([[c >= 0 ? 'Increase' : 'Decrease', `${f(Math.abs(c))}%`]], 'formula', { steps: ['change = (new − old) / |old| × 100'] }) }),
  T('profit', 'Profit & loss', 'Finance', 'Profit or loss from cost and selling price.', 'profit loss margin cost selling', [fx('c', 'Cost price', '500'), fx('s', 'Selling price', '650')], v => { const c = num(v, 'c'), s = num(v, 's'); if (c === 0) throw new Error('Cost must not be zero'); return out([[s >= c ? 'Profit' : 'Loss', f(Math.abs(s - c))], ['Percent of cost', `${f((Math.abs(s - c) / c) * 100)}%`]], 'formula') }),
  T('discount', 'Discount', 'Finance', 'Price after discount.', 'discount sale price percent off', [fx('p', 'Original price', '1200'), fx('d', 'Discount (%)', '15')], v => { const p = num(v, 'p'), d = num(v, 'd'); if (d < 0 || d > 100) throw new Error('Discount must be 0–100'); return out([['You save', f((p * d) / 100)], ['Final price', f(p * (1 - d / 100))]], 'formula') }),
  T('emi', 'Loan EMI', 'Finance', 'EMI = P·r·(1+r)ⁿ / ((1+r)ⁿ − 1), monthly compounding. Excludes fees, taxes, insurance.', 'loan emi mortgage monthly payment', [fx('P', 'Loan amount', '100000'), fx('r', 'Annual rate (%)', '12'), fx('y', 'Tenure (years)', '1')], v => {
    const P = num(v, 'P'), r = num(v, 'r') / 1200, n = Math.round(num(v, 'y') * 12); if (P <= 0 || n < 1) throw new Error('Loan and tenure must be positive'); if (r < 0) throw new Error('Rate must not be negative')
    const e = r === 0 ? P / n : (P * r * (1 + r) ** n) / ((1 + r) ** n - 1); return out([['Monthly EMI', f(e)], ['Total payment', f(e * n)], ['Total interest', f(e * n - P)], ['Payments', String(n)]], 'formula', { steps: ['r = annual rate / 12 / 100', 'EMI = P·r·(1+r)ⁿ / ((1+r)ⁿ − 1)'] })
  }),
  T('fv', 'Future value', 'Finance', 'FV = PV(1 + r)^t, annual compounding.', 'future value finance', [fx('pv', 'Present value', '1000'), fx('r', 'Annual rate (%)', '6'), fx('t', 'Years', '10')], v => { const pv = num(v, 'pv'), r = num(v, 'r') / 100, t = num(v, 't'); return out([['Future value', f(pv * (1 + r) ** t)]], 'formula') }),
  T('pv', 'Present value', 'Finance', 'PV = FV / (1 + r)^t, annual compounding.', 'present value discount finance', [fx('fv', 'Future value', '1000'), fx('r', 'Annual rate (%)', '6'), fx('t', 'Years', '10')], v => { const fv = num(v, 'fv'), r = num(v, 'r') / 100, t = num(v, 't'); if (r <= -1) throw new Error('Rate must be > −100%'); return out([['Present value', f(fv / (1 + r) ** t)]], 'formula') }),
]
export const CATS = [...new Set(TOOLS.map(t => t.cat))]
