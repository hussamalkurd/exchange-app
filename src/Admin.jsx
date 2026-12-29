import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowUpLeft, Check, Lock, LogOut, Save, Wand2 } from 'lucide-react'
import logoMark from './assets/logo-mark.png'
import { BASES, CODES, CURRENCIES, formatRate, officialRate, useOfficialRates } from './rates'
import { quoteProblem } from './data/rate-rules.js'
import TransfersEditor from './AdminTransfers'
import { api } from './adminApi'

const SESSION_KEY = 'dollar-top-admin'
const dateTimeFmt = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })

/** Saved rates -> editable form: { demo, bases: { ILS: { USD: { buy: '3.31', sell: '3.35' } } } } */
function toDraft(rates) {
  const bases = {}
  for (const base of BASES) {
    bases[base] = {}
    for (const code of CODES) {
      if (code === base) continue
      const row = rates?.bases?.[base]?.find((r) => r.code === code)
      bases[base][code] = { buy: row ? String(row.buy) : '', sell: row ? String(row.sell) : '' }
    }
  }
  return { demo: Boolean(rates?.demo), bases }
}

const num = (s) => (s.trim() === '' ? undefined : Number(s.replace(/,/g, '')))

/** Form -> payload for the API, plus problems per cell. */
function fromDraft(draft, official) {
  const bases = {}
  const errors = {}
  for (const base of BASES) {
    bases[base] = []
    for (const [code, { buy, sell }] of Object.entries(draft.bases[base])) {
      const b = num(buy)
      const s = num(sell)
      if (b === undefined && s === undefined) continue
      const bad = (n) => n === undefined || !Number.isFinite(n) || n <= 0
      if (bad(b) || bad(s)) { errors[`${base}.${code}`] = 'اكتب سعر الشراء والبيع معاً بأرقام صحيحة'; continue }
      const problem = quoteProblem(b, s, officialRate(official, base, code))
      if (problem) { errors[`${base}.${code}`] = problem; continue }
      bases[base].push({ code, buy: b, sell: s })
    }
  }
  return { payload: { demo: draft.demo, bases }, errors }
}

function round(n) {
  const digits = n >= 100 ? 2 : n >= 1 ? 3 : n >= 0.1 ? 4 : 5
  return String(Number(n.toFixed(digits)))
}

function Login({ onLogin }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await api('PUT', password, { checkOnly: true })
      sessionStorage.setItem(SESSION_KEY, password)
      onLogin(password)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit}>
        <img src={logoMark} alt="" width="72" height="72" />
        <h1>لوحة التحكم</h1>
        <p>الدولار توب للصرافة والدفع الإلكتروني</p>
        <label>
          كلمة السر
          <input type="password" autoComplete="current-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="admin-error" role="alert"><AlertTriangle size={17} /> {error}</p>}
        <button className="button button-large button-block" disabled={busy}>
          <Lock size={17} /> {busy ? 'جارٍ التحقق…' : 'دخول'}
        </button>
      </form>
    </div>
  )
}

function RatesEditor({ password, onLogout }) {
  const official = useOfficialRates()
  const [saved, setSaved] = useState(null)
  const [draft, setDraft] = useState(null)
  const [base, setBase] = useState(BASES[0])
  const [margin, setMargin] = useState('0.5')
  const [status, setStatus] = useState({ type: 'idle' })

  useEffect(() => {
    api('GET')
      .then((rates) => { setSaved(rates); setDraft(toDraft(rates)) })
      .catch((err) => setStatus({ type: 'error', text: `تعذّر تحميل الأسعار: ${err.message}` }))
  }, [])

  const { payload, errors } = useMemo(() => (draft ? fromDraft(draft, official) : { payload: null, errors: {} }), [draft, official])
  const dirty = draft && saved && JSON.stringify(draft) !== JSON.stringify(toDraft(saved))

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (!draft) {
    return <div className="admin-loading">{status.type === 'error' ? status.text : 'جارٍ تحميل الأسعار…'}</div>
  }

  const setCell = (code, field, value) => {
    setStatus({ type: 'idle' })
    setDraft((d) => ({ ...d, bases: { ...d.bases, [base]: { ...d.bases[base], [code]: { ...d.bases[base][code], [field]: value.replace(/[^\d.,]/g, '') } } } }))
  }

  const fillFromOfficial = () => {
    const m = Number(margin) / 100
    if (!Number.isFinite(m) || m < 0 || m > 0.2) { setStatus({ type: 'error', text: 'الهامش لازم يكون بين 0 و 20٪' }); return }
    const filled = {}
    for (const code of Object.keys(draft.bases[base])) {
      const off = officialRate(official, base, code)
      filled[code] = off ? { buy: round(off * (1 - m)), sell: round(off * (1 + m)) } : draft.bases[base][code]
    }
    setDraft((d) => ({ ...d, bases: { ...d.bases, [base]: filled } }))
    setStatus({ type: 'info', text: `تمت تعبئة أسعار ${CURRENCIES[base].tab} من السعر الرسمي. راجعها واضغط حفظ.` })
  }

  const save = async () => {
    const bad = Object.keys(errors)
    if (bad.length) {
      const [b] = bad[0].split('.')
      setBase(b)
      setStatus({ type: 'error', text: `في ${bad.length} سعر غلط أو ناقص (أول واحد بتبويب ${CURRENCIES[b].tab})، صلّحهم قبل الحفظ` })
      return
    }
    setStatus({ type: 'saving' })
    try {
      const rates = await api('PUT', password, payload)
      setSaved(rates); setDraft(toDraft(rates))
      setStatus({ type: 'success', text: 'تم حفظ الأسعار، وبتظهر على الموقع خلال ثواني.' })
    } catch (err) {
      if (/كلمة السر/.test(err.message)) onLogout()
      setStatus({ type: 'error', text: err.message })
    }
  }

  const rows = Object.entries(draft.bases[base])
  const countFor = (b) => Object.values(draft.bases[b]).filter((r) => r.buy || r.sell).length

  return (
    <div className="admin-body container">
      <div className="admin-card">
        <div className="admin-card-head">
          <div>
            <h1>أسعار الشراء والبيع</h1>
            <p>آخر حفظ: {saved?.updatedAt ? dateTimeFmt.format(new Date(saved.updatedAt)) : '—'}</p>
          </div>
          <label className="admin-toggle">
            <input type="checkbox" checked={draft.demo} onChange={(e) => setDraft({ ...draft, demo: e.target.checked })} />
            <span>إظهار كلمة "تجريبية" على الموقع</span>
          </label>
        </div>

        {BASES.length > 1 && <div className="base-tabs" role="group" aria-label="العملة الأساسية">
          {BASES.map((b) => (
            <button key={b} type="button" aria-pressed={b === base} onClick={() => setBase(b)}>
              <span aria-hidden="true">{CURRENCIES[b].flag}</span> {CURRENCIES[b].tab} <small>({countFor(b)})</small>
            </button>
          ))}
        </div>}

        <p className="admin-hint">
          الأسعار بـ<b>{CURRENCIES[base].name}</b> لكل وحدة واحدة من العملة. اترك الخانتين فاضيات إذا ما بتتعاملوا بهاي العملة.
        </p>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th scope="col">العملة</th><th scope="col">السعر الرسمي</th><th scope="col">نشتري</th><th scope="col">نبيع</th></tr>
            </thead>
            <tbody>
              {rows.map(([code, cell]) => {
                const off = officialRate(official, base, code)
                const err = errors[`${base}.${code}`]
                return (
                  <tr key={code} className={err ? 'has-error' : ''}>
                    <th scope="row">
                      <span className="currency-name">
                        <span className="flag" aria-hidden="true">{CURRENCIES[code].flag}</span>
                        <span>{CURRENCIES[code].name}<small dir="ltr">{code}</small></span>
                      </span>
                      {err && <span className="admin-cell-note error">{err}</span>}
                    </th>
                    <td dir="ltr" className="official">{formatRate(off)}</td>
                    <td><input dir="ltr" inputMode="decimal" aria-label={`سعر شراء ${code}`} value={cell.buy} onChange={(e) => setCell(code, 'buy', e.target.value)} placeholder="—" /></td>
                    <td><input dir="ltr" inputMode="decimal" aria-label={`سعر بيع ${code}`} value={cell.sell} onChange={(e) => setCell(code, 'sell', e.target.value)} placeholder="—" /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="admin-fill">
          <Wand2 size={18} aria-hidden="true" />
          <span>تعبئة أسعار {CURRENCIES[base].tab} من السعر الرسمي بهامش</span>
          <input dir="ltr" inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} aria-label="الهامش بالنسبة المئوية" />
          <span>٪</span>
          <button type="button" className="button button-ghost-dark" onClick={fillFromOfficial} disabled={official.status !== 'ready'}>تعبئة</button>
        </div>
      </div>

      <div className="admin-savebar">
        <div className={`admin-status ${status.type}`} role="status">
          {status.type === 'success' && <Check size={18} />}
          {status.type === 'error' && <AlertTriangle size={18} />}
          {status.text || (dirty ? 'في تعديلات ما انحفظت' : 'كل التعديلات محفوظة')}
        </div>
        <button className="button button-large" onClick={save} disabled={status.type === 'saving' || !dirty}>
          <Save size={18} /> {status.type === 'saving' ? 'جارٍ الحفظ…' : 'حفظ الأسعار'}
        </button>
      </div>
    </div>
  )
}

const SECTIONS = [['rates', 'الأسعار'], ['transfers', 'حسابات التحويل']]

function Editor({ password, onLogout }) {
  const [section, setSection] = useState(() => (location.hash === '#transfers' ? 'transfers' : 'rates'))
  const pick = (key) => { setSection(key); history.replaceState(null, '', key === 'rates' ? location.pathname : `#${key}`) }
  return <>
    <div className="container admin-sections-wrap">
      <div className="admin-sections" role="group" aria-label="القسم">
        {SECTIONS.map(([key, label]) => <button key={key} type="button" aria-pressed={section === key} onClick={() => pick(key)}>{label}</button>)}
      </div>
    </div>
    {section === 'rates' ? <RatesEditor password={password} onLogout={onLogout} /> : <TransfersEditor password={password} onLogout={onLogout} />}
  </>
}

export default function Admin() {
  const [password, setPassword] = useState(() => sessionStorage.getItem(SESSION_KEY) || '')

  useEffect(() => {
    document.title = 'لوحة التحكم | الدولار توب'
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.appendChild(robots)
  }, [])

  const logout = () => { sessionStorage.removeItem(SESSION_KEY); setPassword('') }

  return (
    <div className="admin">
      <header className="admin-top">
        <div className="container admin-top-inner">
          <a className="brand" href="/">
            <img className="brand-mark" src={logoMark} alt="" width="40" height="40" />
            <span className="brand-text"><b>الدولار توب</b><small>لوحة التحكم</small></span>
          </a>
          <div className="admin-top-actions">
            <a href="/" target="_blank" rel="noreferrer">عرض الموقع <ArrowUpLeft size={16} /></a>
            {password && <button type="button" onClick={logout}><LogOut size={16} /> خروج</button>}
          </div>
        </div>
      </header>
      {password ? <Editor password={password} onLogout={logout} /> : <Login onLogin={setPassword} />}
    </div>
  )
}
