import { useEffect, useMemo, useRef, useState } from 'react'
import { M, evaluate, fmt, pre, trig, Res } from './engine/core'
import { UNITS, convertUnit } from './engine/misc'
import type { Tool, Out, Field } from './tools'

const KIND: Record<string, string> = { formula: 'Closed-form formula', symbolic: 'Symbolic / mixed (see note)', numerical: 'Numerical approximation' }
const SCI: [string, string][] = [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['asin', 'asin('], ['acos', 'acos('], ['atan', 'atan('], ['sinh', 'sinh('], ['cosh', 'cosh('], ['tanh', 'tanh('], ['asinh', 'asinh('], ['acosh', 'acosh('], ['atanh', 'atanh('],
  ['log', 'log('], ['ln', 'ln('], ['eˣ', 'exp('], ['10ˣ', '10^('], ['x²', '^2'], ['x³', '^3'], ['xʸ', '^'], ['√', 'sqrt('], ['∛', 'cbrt('], ['ʸ√x', 'nthRoot('], ['x!', '!'], ['|x|', 'abs('], ['1/x', '1/('], ['nCr', 'combinations('], ['nPr', 'permutations('],
  ['gcd', 'gcd('], ['lcm', 'lcm('], ['floor', 'floor('], ['ceil', 'ceil('], ['round', 'round('], ['sign', 'sign('], ['rand', 'random()'], ['π', 'π'], ['e', 'e'], [',', ','], ['mod', ' mod ']]
const PAD: string[] = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '%', '+', '(', ')', 'ans', '^']

export function Calc({ settings, setSettings, addHist, reuse }: any) {
  const [expr, setExpr] = useState(''); const [out, setOut] = useState<Res | null>(null); const [ans, setAns] = useState<any>(0)
  const [mem, setMem] = useState<number | null>(null); const [note, setNote] = useState(''); const ref = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (expr.trim() ? evaluate(expr, settings.angle, settings.precision, ans) : null), [expr, settings.angle, settings.precision, ans])
  useEffect(() => { if (reuse?.text) { setExpr(reuse.text); setOut(null); ref.current?.focus() } }, [reuse])
  const ins = (t: string) => {
    const el = ref.current!; const s = el.selectionStart ?? expr.length, e = el.selectionEnd ?? s
    setExpr(expr.slice(0, s) + t + expr.slice(e)); setOut(null)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + t.length, s + t.length) })
  }
  const back = () => { const el = ref.current!; const s = el.selectionStart ?? expr.length, e = el.selectionEnd ?? s; const a = s === e ? Math.max(0, s - 1) : s; setExpr(expr.slice(0, a) + expr.slice(e)); setOut(null); requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a, a) }) }
  const calc = () => { const r = evaluate(expr, settings.angle, settings.precision, ans); setOut(r); if (r.ok) { setAns(r.value); addHist(expr, r.text) } }
  const cur = out?.ok ? out.value : preview?.ok ? preview.value : null
  const memOp = (op: string) => {
    setNote('')
    if (op === 'MC') return setMem(null)
    if (op === 'MR') { if (mem === null) return setNote('Memory is empty'); return ins(fmt(mem, 15)) }
    if (typeof cur !== 'number') return setNote('Calculate a real number first')
    setMem(op === 'MS' ? cur : op === 'M+' ? (mem ?? 0) + cur : (mem ?? 0) - cur)
  }
  const shown = out?.ok ? out.text : preview?.ok ? preview.text : ''
  return (
    <div className="calc">
      <section className="display" aria-label="Display">
        <div className="chips">
          <span className="chip">Scientific</span>
          <button className="chip btn" onClick={() => setSettings({ angle: settings.angle === 'DEG' ? 'RAD' : 'DEG' })} aria-label={`Angle mode ${settings.angle}. Toggle`}>{settings.angle}</button>
          <span className="chip">Precision {settings.precision}</span>
          <span className="chip">Memory: {mem === null ? 'empty' : fmt(mem, 8)}</span>
        </div>
        <label className="sr" htmlFor="expr">Expression</label>
        <input id="expr" ref={ref} className="expr" value={expr} autoFocus autoComplete="off" spellCheck={false} placeholder="Type or tap an expression"
          onChange={e => { setExpr(e.target.value); setOut(null) }} onKeyDown={e => { if (e.key === 'Enter') calc(); if (e.key === 'Escape') { setExpr(''); setOut(null) } }} />
        <div className="result" aria-live="polite">{out?.ok ? '= ' + out.text : <span className="muted">{shown ? '≈ ' + shown : ' '}</span>}</div>
        {out && !out.ok && <div className="error" role="alert"><b>Error:</b> {out.error}</div>}
        {note && <div className="muted">{note}</div>}
        <div className="row">
          <button className="btn" disabled={!shown} onClick={() => navigator.clipboard?.writeText(shown)}>Copy result</button>
          {['MC', 'MR', 'M+', 'M-', 'MS'].map(m => <button key={m} className="btn" onClick={() => memOp(m)}>{m}</button>)}
        </div>
      </section>
      <div className="keyboards">
        <div className="keys sci">{SCI.map(([l, t]) => <button key={l} className="key f" onClick={() => ins(t)} aria-label={l}>{l}</button>)}</div>
        <div className="keys pad">
          {PAD.map(k => <button key={k} className={'key ' + ('+-×÷'.includes(k) ? 'op' : 'n')} onClick={() => ins(k)}>{k}</button>)}
          <button className="key del" onClick={() => { setExpr(''); setOut(null) }}>AC</button>
          <button className="key del" onClick={back} aria-label="Backspace">⌫</button>
          <button className="key eq" onClick={calc}>=</button>
        </div>
      </div>
    </div>
  )
}

const COLORS = ['#18B6A4', '#4F8CFF', '#F5A524', '#EF6461', '#A78BFA']
export function Graph({ angle, theme }: any) {
  const [fs, setFs] = useState([{ e: 'x^2', on: true }, { e: 'sin(x)', on: true }])
  const [v, setV] = useState({ x0: -10, x1: 10, y0: -6, y1: 6 }); const [deg, setDeg] = useState(angle === 'DEG'); const [hov, setHov] = useState('')
  const cv = useRef<HTMLCanvasElement>(null); const drag = useRef<any>(null)
  const comp = useMemo(() => fs.map(f => { try { return M.compile(pre(f.e.replace(/^\s*y\s*=/i, ''))) } catch { return null } }), [fs])
  const val = (c: any, x: number) => { try { const y = c.evaluate({ ...trig(deg ? 'DEG' : 'RAD'), x }); return typeof y === 'number' && isFinite(y) ? y : NaN } catch { return NaN } }
  useEffect(() => {
    const c = cv.current!; const w = c.clientWidth, h = c.clientHeight, d = devicePixelRatio || 1; c.width = w * d; c.height = h * d
    const g = c.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); const cs = getComputedStyle(document.documentElement); const col = (n: string) => cs.getPropertyValue(n).trim()
    g.fillStyle = col('--p1'); g.fillRect(0, 0, w, h); const X = (x: number) => ((x - v.x0) / (v.x1 - v.x0)) * w, Y = (y: number) => h - ((y - v.y0) / (v.y1 - v.y0)) * h
    const nice = (r: number) => { const p = 10 ** Math.floor(Math.log10(r)); const m = r / p; return (m < 2 ? 1 : m < 5 ? 2 : 5) * p }
    g.font = '11px Inter, sans-serif'; g.fillStyle = col('--mu'); g.lineWidth = 1
    const sx = nice((v.x1 - v.x0) / 8), sy = nice((v.y1 - v.y0) / 6)
    for (let x = Math.ceil(v.x0 / sx) * sx; x <= v.x1; x += sx) { g.strokeStyle = col('--bd'); g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), h); g.stroke(); g.fillText(fmt(x, 6), X(x) + 2, Math.min(h - 3, Math.max(11, Y(0) + 12))) }
    for (let y = Math.ceil(v.y0 / sy) * sy; y <= v.y1; y += sy) { g.strokeStyle = col('--bd'); g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(w, Y(y)); g.stroke(); g.fillText(fmt(y, 6), Math.min(w - 30, Math.max(2, X(0) + 3)), Y(y) - 2) }
    g.strokeStyle = col('--tx'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(0), h); g.moveTo(0, Y(0)); g.lineTo(w, Y(0)); g.stroke()
    fs.forEach((f, i) => {
      const cm = comp[i]; if (!f.on || !cm) return; g.strokeStyle = COLORS[i % COLORS.length]; g.lineWidth = 2; g.beginPath(); let prev: number | null = null
      for (let px = 0; px <= w; px++) { const y = val(cm, v.x0 + (px / w) * (v.x1 - v.x0)); if (isNaN(y)) { prev = null; continue } const py = Y(y); if (prev === null || Math.abs(py - prev) > h * 2) g.moveTo(px, py); else g.lineTo(px, py); prev = py }
      g.stroke()
    })
  }, [fs, v, comp, deg, theme])
  useEffect(() => {
    const c = cv.current!; const onW = (e: WheelEvent) => { e.preventDefault(); const r = c.getBoundingClientRect(); const k = e.deltaY > 0 ? 1.15 : 1 / 1.15; const fx = (e.clientX - r.left) / r.width, fy = 1 - (e.clientY - r.top) / r.height
      setV(p => { const cx = p.x0 + fx * (p.x1 - p.x0), cy = p.y0 + fy * (p.y1 - p.y0); return { x0: cx - (cx - p.x0) * k, x1: cx + (p.x1 - cx) * k, y0: cy - (cy - p.y0) * k, y1: cy + (p.y1 - cy) * k } }) }
    c.addEventListener('wheel', onW, { passive: false }); return () => c.removeEventListener('wheel', onW)
  }, [])
  const num = (k: keyof typeof v) => <label>{k}<input type="number" step="any" value={v[k]} onChange={e => { const n = Number(e.target.value); if (isFinite(n)) setV({ ...v, [k]: n }) }} /></label>
  const bad = v.x0 >= v.x1 || v.y0 >= v.y1
  return (
    <div className="graph">
      <div className="fl">
        {fs.map((f, i) => <div className="row" key={i}>
          <input type="checkbox" checked={f.on} aria-label={`Show function ${i + 1}`} onChange={e => setFs(fs.map((q, j) => (j === i ? { ...q, on: e.target.checked } : q)))} />
          <span className="swatch" style={{ background: COLORS[i % 5] }} aria-hidden />
          <input className="grow" value={f.e} aria-label={`Function ${i + 1}`} placeholder="y = ..." onChange={e => setFs(fs.map((q, j) => (j === i ? { ...q, e: e.target.value } : q)))} />
          {!comp[i] && <span className="error">Invalid</span>}
          <button className="btn" aria-label={`Remove function ${i + 1}`} onClick={() => setFs(fs.filter((_, j) => j !== i))}>✕</button>
        </div>)}
        {fs.length < 5 && <button className="btn" onClick={() => setFs([...fs, { e: '', on: true }])}>+ Add function</button>}
      </div>
      <div className="row wrap">{num('x0')}{num('x1')}{num('y0')}{num('y1')}
        <button className="btn" onClick={() => setDeg(!deg)}>Trig: {deg ? 'DEG' : 'RAD'}</button>
        <button className="btn" onClick={() => setV({ x0: -10, x1: 10, y0: -6, y1: 6 })}>Reset</button></div>
      {bad && <div className="error" role="alert"><b>Error:</b> min must be less than max</div>}
      <canvas ref={cv} className="plot" role="img" aria-label="Function graph. Drag to pan, scroll to zoom."
        onPointerDown={e => { (e.target as any).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, v } }}
        onPointerUp={() => (drag.current = null)}
        onPointerMove={e => { const r = cv.current!.getBoundingClientRect(); const dg = drag.current
          if (dg) { const dx = ((e.clientX - dg.x) / r.width) * (dg.v.x1 - dg.v.x0), dy = ((e.clientY - dg.y) / r.height) * (dg.v.y1 - dg.v.y0); setV({ x0: dg.v.x0 - dx, x1: dg.v.x1 - dx, y0: dg.v.y0 + dy, y1: dg.v.y1 + dy }) }
          const x = v.x0 + ((e.clientX - r.left) / r.width) * (v.x1 - v.x0); const i = fs.findIndex((f, k) => f.on && comp[k]); setHov(i >= 0 ? `x = ${fmt(x, 6)}, y = ${fmt(val(comp[i], x), 6)}` : `x = ${fmt(x, 6)}`) }} />
      <div className="muted" aria-live="off">{hov || 'Drag to pan · scroll or pinch-free wheel to zoom · hover to trace first visible function'}</div>
    </div>
  )
}

export function Units() {
  const cats = Object.keys(UNITS); const [cat, setCat] = useState('Length'); const [val, setVal] = useState('1'); const [from, setFrom] = useState('km'); const [to, setTo] = useState('mi')
  const us = Object.keys(UNITS[cat]); const pick = (c: string) => { setCat(c); const u = Object.keys(UNITS[c]); setFrom(u[0]); setTo(u[1] ?? u[0]) }
  let res = '', err = ''; const n = Number(val)
  if (val.trim() === '' || !isFinite(n)) err = 'Enter a valid number'; else try { res = fmt(convertUnit(cat, n, from, to), 12) } catch (e: any) { err = e.message }
  const sel = (v: string, s: (x: string) => void, l: string) => <label>{l}<select value={v} onChange={e => s(e.target.value)}>{us.map(u => <option key={u}>{u}</option>)}</select></label>
  return (
    <div className="form">
      <label>Category<select value={cat} onChange={e => pick(e.target.value)}>{cats.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Value<input value={val} onChange={e => setVal(e.target.value)} inputMode="decimal" /></label>
      {sel(from, setFrom, 'From')}{sel(to, setTo, 'To')}
      <div className="row"><button className="btn" onClick={() => { setFrom(to); setTo(from) }}>⇄ Swap units</button></div>
      {err ? <div className="error" role="alert"><b>Error:</b> {err}</div> : <div className="result" aria-live="polite">{val} {from} = {res} {to}</div>}
      <div className="muted">Factors are exact SI/NIST definitions (US customary units). Temperature uses offsets.</div>
    </div>
  )
}

export function ToolView({ tool }: { tool: Tool }) {
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries((tool.fields || []).map((f: Field) => [f.key, f.def ?? (f.options ? f.options[0] : '')])))
  const [res, setRes] = useState<Out | null>(null); const [err, setErr] = useState('')
  const run = () => { try { setRes(tool.run!(vals)); setErr('') } catch (e: any) { setRes(null); setErr(e.message || String(e)) } }
  return (
    <form className="form" onSubmit={e => { e.preventDefault(); run() }}>
      {tool.fields!.map(f => <label key={f.key}>{f.label}
        {f.type === 'select' ? <select value={vals[f.key]} onChange={e => setVals({ ...vals, [f.key]: e.target.value })}>{f.options!.map(o => <option key={o}>{o}</option>)}</select>
          : f.type === 'textarea' ? <textarea rows={3} value={vals[f.key]} onChange={e => setVals({ ...vals, [f.key]: e.target.value })} />
          : <input value={vals[f.key]} onChange={e => setVals({ ...vals, [f.key]: e.target.value })} autoComplete="off" />}
        {f.hint && <small className="muted">{f.hint}</small>}</label>)}
      <div className="row"><button className="btn primary" type="submit">Calculate</button></div>
      {err && <div className="error" role="alert"><b>Error:</b> {err}</div>}
      {res && <div className="out" aria-live="polite">
        <div className="badge">Method: {KIND[res.kind]}</div>
        <dl>{res.rows.map(([l, x]) => <div key={l} className="orow"><dt>{l}</dt><dd>{x}</dd></div>)}</dl>
        {res.steps && <><h3>Steps</h3><ol>{res.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></>}
        {!res.steps && <div className="muted">No step-by-step working is available for this result.</div>}
        {res.note && <div className="muted">Note: {res.note}</div>}
      </div>}
    </form>
  )
}
