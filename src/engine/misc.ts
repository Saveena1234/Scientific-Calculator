// Unit conversion and number-system helpers (pure TypeScript).
export const UNITS: Record<string, Record<string, number>> = {
  Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  Area: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, ha: 1e4, acre: 4046.8564224, 'ft²': 0.09290304, 'in²': 6.4516e-4 },
  Volume: { L: 1, mL: 0.001, 'm³': 1000, 'gal (US)': 3.785411784, 'qt (US)': 0.946352946, 'cup (US)': 0.2365882365, 'ft³': 28.316846592 },
  Mass: { kg: 1, g: 0.001, mg: 1e-6, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
  Time: { s: 1, ms: 0.001, min: 60, h: 3600, day: 86400, week: 604800 },
  Speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, kn: 1852 / 3600, 'ft/s': 0.3048 },
  Pressure: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, psi: 6894.757293168, mmHg: 133.322387415 },
  Energy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6, eV: 1.602176634e-19, BTU: 1055.05585262 },
  Power: { W: 1, kW: 1000, hp: 745.69987158227, 'BTU/h': 0.29307107 },
  Force: { N: 1, kN: 1000, lbf: 4.4482216152605, kgf: 9.80665, dyn: 1e-5 },
  Angle: { deg: 1, rad: 180 / Math.PI, grad: 0.9, turn: 360 },
  'Data storage': { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1048576, GiB: 1073741824, bit: 0.125 },
  Temperature: { '°C': 1, '°F': 1, K: 1 },
}
export function convertUnit(cat: string, v: number, from: string, to: string): number {
  if (cat === 'Temperature') {
    const k = from === '°C' ? v + 273.15 : from === '°F' ? ((v - 32) * 5) / 9 + 273.15 : v
    if (k < 0) throw new Error('Temperature is below absolute zero')
    return to === '°C' ? k - 273.15 : to === '°F' ? ((k - 273.15) * 9) / 5 + 32 : k
  }
  return (v * UNITS[cat][from]) / UNITS[cat][to]
}

const DIG = '0123456789abcdefghijklmnopqrstuvwxyz'
export function parseBase(s: string, base: number): bigint {
  s = s.trim().toLowerCase().replace(/[_\s]/g, '')
  let neg = false
  if (s[0] === '-') { neg = true; s = s.slice(1) }
  const pf = ({ 2: '0b', 8: '0o', 16: '0x' } as any)[base]
  if (pf && s.startsWith(pf)) s = s.slice(2)
  if (!s) throw new Error('Enter a value')
  let r = 0n
  for (const c of s) {
    const d = DIG.indexOf(c)
    if (d < 0 || d >= base) throw new Error(`'${c}' is not a valid base-${base} digit`)
    r = r * BigInt(base) + BigInt(d)
  }
  return neg ? -r : r
}
