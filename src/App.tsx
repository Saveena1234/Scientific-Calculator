import { useEffect, useMemo, useState } from 'react'
import { TOOLS, CATS } from './tools'
import { Calc, Graph, Units, ToolView } from './components'

function useLS<T>(k: string, d: T): [T, (v: T | ((p: T) => T)) => void] {
  const [s, set] = useState<T>(() => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d } catch { return d } })
  useEffect(() => { try { localStorage.setItem(k, JSON.stringify(s)) } catch { /* storage unavailable */ } }, [k, s])
  return [s, set as any]
}
const getId = () => location.hash.slice(1) || 'calculator'
type H = { id: number; expr: string; result: string; t: number; pin: boolean }

export default function App() {
  const [settings, setS] = useLS('nexus.settings', { theme: 'dark', angle: 'DEG', precision: 14 })
  const setSettings = (p: any) => setS({ ...settings, ...p })
  const [hist, setHist] = useLS<H[]>('nexus.history', [])
  const [id, setId] = useState(getId); const [q, setQ] = useState(''); const [hq, setHq] = useState('')
  const wide = innerWidth > 900; const [side, setSide] = useState(wide); const [right, setRight] = useState(wide); const [modal, setModal] = useState<null | 'help' | 'settings'>(null)
  const [reuse, setReuse] = useState<any>(null)
  useEffect(() => { const f = () => setId(getId()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { document.documentElement.dataset.theme = settings.theme }, [settings.theme])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { setModal(null); setQ('') } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const tool = TOOLS.find(t => t.id === id) || TOOLS[0]
  const go = (i: string) => { location.hash = i; setQ(''); if (innerWidth <= 900) setSide(false) }
  const results = useMemo(() => { const s = q.toLowerCase().trim(); return s ? TOOLS.filter(t => `${t.name} ${t.keywords} ${t.desc} ${t.cat}`.toLowerCase().includes(s)).slice(0, 8) : [] }, [q])
  const addHist = (expr: string, result: string) => setHist(h => [{ id: Date.now() + Math.random(), expr, result, t: Date.now(), pin: false }, ...h].slice(0, 500))
  const hl = hist.filter(h => (h.expr + h.result).toLowerCase().includes(hq.toLowerCase())).sort((a, b) => +b.pin - +a.pin || b.t - a.t)

  return (
    <div className="app">
      <header className="top">
        <button className="btn" aria-label="Toggle sidebar" aria-expanded={side} onClick={() => setSide(!side)}>☰</button>
        <div className="logo">NEXUS<span>CALC</span></div>
        <select aria-label="Calculator mode" value={tool.cat} onChange={e => go(TOOLS.find(t => t.cat === e.target.value)!.id)}>{CATS.map(c => <option key={c}>{c}</option>)}</select>
        <div className="search">
          <input type="search" aria-label="Search tools" placeholder="Search tools (e.g. matrix inverse)" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && results[0]) go(results[0].id) }} />
          {q && <ul className="sr-list" role="listbox">{results.length ? results.map(t => <li key={t.id}><button role="option" aria-selected="false" onClick={() => go(t.id)}><b>{t.name}</b> <small>{t.cat}</small><br /><small>{t.desc}</small></button></li>) : <li className="muted pad">No matching tool</li>}</ul>}
        </div>
        <button className="btn" aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => setSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}>{settings.theme === 'dark' ? '☀ Light' : '☾ Dark'}</button>
        <button className="btn" onClick={() => setModal('settings')}>Settings</button>
        <button className="btn" onClick={() => setModal('help')}>Help</button>
        <button className="btn" aria-label="Toggle history panel" aria-expanded={right} onClick={() => setRight(!right)}>History</button>
      </header>
      <div className="body">
        {side && <nav className="side" aria-label="Tools">{CATS.map(c => <div key={c}><h2>{c}</h2>{TOOLS.filter(t => t.cat === c).map(t => <button key={t.id} className={t.id === tool.id ? 'on' : ''} aria-current={t.id === tool.id ? 'page' : undefined} onClick={() => go(t.id)}>{t.name}</button>)}</div>)}</nav>}
        <main>
          <h1>{tool.name}</h1><p className="muted">{tool.desc}</p>
          {tool.custom === 'calc' ? <Calc settings={settings} setSettings={setSettings} addHist={addHist} reuse={reuse} />
            : tool.custom === 'graph' ? <Graph angle={settings.angle} theme={settings.theme} />
            : tool.custom === 'units' ? <Units /> : <ToolView key={tool.id} tool={tool} />}
        </main>
        {right && <aside className="hist" aria-label="History">
          <h2>History</h2>
          <input type="search" aria-label="Search history" placeholder="Search history" value={hq} onChange={e => setHq(e.target.value)} />
          <ul>{hl.map(h => <li key={h.id}>
            <div className="hx">{h.pin ? '📌 ' : ''}{h.expr}</div><div className="hr">= {h.result}</div><small className="muted">{new Date(h.t).toLocaleString()}</small>
            <div className="row">
              <button className="btn" onClick={() => { go('calculator'); setReuse({ text: h.expr, n: Date.now() }) }}>Use</button>
              <button className="btn" onClick={() => navigator.clipboard?.writeText(h.result)}>Copy</button>
              <button className="btn" onClick={() => setHist(hist.map(x => (x.id === h.id ? { ...x, pin: !x.pin } : x)))}>{h.pin ? 'Unpin' : 'Pin'}</button>
              <button className="btn" aria-label="Delete entry" onClick={() => setHist(hist.filter(x => x.id !== h.id))}>✕</button></div></li>)}
            {!hl.length && <li className="muted">No calculations yet. History is stored only in this browser.</li>}</ul>
          {hist.length > 0 && <button className="btn" onClick={() => { if (confirm('Clear all history?')) setHist([]) }}>Clear history</button>}
        </aside>}
      </div>
      {modal && <div className="modal" role="dialog" aria-modal="true" aria-label={modal} onClick={() => setModal(null)}><div className="card" onClick={e => e.stopPropagation()}>
        {modal === 'settings' ? <>
          <h2>Settings</h2>
          <label>Display precision (significant digits)<input type="number" min={4} max={15} value={settings.precision} onChange={e => setSettings({ precision: Math.min(15, Math.max(4, Number(e.target.value) || 14)) })} /></label>
          <label>Angle mode<select value={settings.angle} onChange={e => setSettings({ angle: e.target.value })}><option>DEG</option><option>RAD</option></select></label>
          <p className="muted">Precision affects display only; calculations use full double precision.</p>
        </> : <>
          <h2>Help</h2>
          <ul>
            <li>Type an expression and press <kbd>Enter</kbd>; <kbd>Esc</kbd> clears or closes dialogs; <kbd>Ctrl/Cmd+Z</kbd> undoes typing.</li>
            <li><b>Percent:</b> <code>n%</code> means n/100 (so <code>200*15%</code> = 30). Use <code>mod</code> for modulo: <code>10 mod 3</code>.</li>
            <li>Implicit multiplication works: <code>2π</code>, <code>3(4+1)</code>. Roots: <code>nthRoot(27,3)</code>.</li>
            <li>DEG/RAD affects sin/cos/tan and inverses. Complex results are reported as errors here; use the Complex tool.</li>
            <li>Result badges tell you whether a value is a closed-form formula, symbolic, or a numerical approximation.</li>
          </ul>
        </>}
        <button className="btn primary" onClick={() => setModal(null)}>Close</button>
      </div></div>}
    </div>
  )
}
