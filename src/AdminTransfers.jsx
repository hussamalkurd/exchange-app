import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Check, ChevronDown, Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { api } from './adminApi'
import { COUNTRIES, FLAG_OF } from './data/countries.js'
import { textOf } from './data/transfer-text.js'
import defaults from './data/default-transfers.js'

const PATH = '/api/transfers'
const FIELDS = ['country', 'flag', 'title', 'text']
const OTHER = '__other'
const dateTimeFmt = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })

const blank = (country = '') => ({
  id: `m${Date.now().toString(36)}`, country, flag: FLAG_OF[country] ?? '',
  title: '', text: '', active: true,
})
// One text block per account; older accounts with separate fields are merged into it.
const normalize = (methods) => methods.map((m) => ({
  ...blank(), ...Object.fromEntries(FIELDS.map((f) => [f, m[f] ?? ''])), text: textOf(m), id: m.id, active: m.active !== false,
}))

/** Picks a country from the list (flag filled in automatically), or "another country" typed by hand. */
function CountryField({ method, onChange }) {
  const known = method.country in FLAG_OF
  const [other, setOther] = useState(Boolean(method.country) && !known)
  const value = other ? OTHER : known ? method.country : ''

  const pick = (e) => {
    const v = e.target.value
    if (v === OTHER) { setOther(true); onChange({ ...method, country: '', flag: '' }); return }
    setOther(false)
    onChange({ ...method, country: v, flag: FLAG_OF[v] ?? '' })
  }

  return <>
    <label>الدولة
      <span className="select-wrap">
        <select value={value} onChange={pick} className={value ? '' : 'empty'}>
          <option value="" disabled>اختر الدولة…</option>
          {COUNTRIES.map(([name, flag]) => <option key={name} value={name}>{flag} {name}</option>)}
          <option value={OTHER}>دولة أخرى…</option>
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </span>
    </label>
    {other && <>
      <label>اسم الدولة<input value={method.country} onChange={(e) => onChange({ ...method, country: e.target.value })} maxLength={40} placeholder="اكتب اسم الدولة" autoFocus /></label>
      <label>العلم (اختياري)<input value={method.flag} onChange={(e) => onChange({ ...method, flag: e.target.value })} maxLength={16} placeholder="🏳️" /></label>
    </>}
  </>
}

function MethodEditor({ method, first, last, invalid, onChange, onMove, onRemove }) {
  const set = (field) => (e) => onChange({ ...method, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const input = (field, label, props) => <label>{label}<input value={method[field]} onChange={set(field)} {...props} /></label>
  return (
    <div id={`method-${method.id}`} className={`method-editor ${method.active ? '' : 'inactive'} ${invalid ? 'invalid' : ''}`}>
      <div className="method-editor-head">
        <b>{method.flag} {method.country || 'حساب جديد'}{method.title && ` – ${method.title}`}</b>
        <div className="method-actions">
          <label><input type="checkbox" checked={method.active} onChange={set('active')} /> ظاهر على الموقع</label>
          <button type="button" onClick={() => onMove(-1)} disabled={first} aria-label="تحريك لفوق"><ArrowUp size={15} /></button>
          <button type="button" onClick={() => onMove(1)} disabled={last} aria-label="تحريك لتحت"><ArrowDown size={15} /></button>
          <button type="button" className="danger" onClick={onRemove}><Trash2 size={15} /> حذف</button>
        </div>
      </div>
      {invalid && <p className="admin-cell-note error">{invalid}</p>}
      <div className="method-fields">
        <div className="row3">
          <CountryField method={method} onChange={onChange} />
        </div>
        {input('title', 'اسم الحساب (يظهر كعنوان)', { placeholder: 'مثلاً: بنك كويت ترك – حساب دولار', maxLength: 80 })}
        <label>تفاصيل الحساب
          <textarea rows="14" value={method.text} onChange={set('text')} maxLength={4000} dir="auto" placeholder="الصق هون تفاصيل الحساب والتعليمات زي ما بتبعتها على واتساب" />
        </label>
      </div>
    </div>
  )
}

const problemOf = (m) => (!m.country.trim() ? 'اختر الدولة' : !m.title.trim() ? 'اكتب اسم الحساب' : null)

export default function TransfersEditor({ password, onLogout }) {
  const [saved, setSaved] = useState(null)
  const [methods, setMethods] = useState(null)
  const [cut, setCut] = useState('')
  const [filter, setFilter] = useState('')
  const [status, setStatus] = useState({ type: 'idle' })
  const [showErrors, setShowErrors] = useState(false)
  const focusId = useRef(null)
  const setFocusId = (id) => { focusId.current = id }

  useEffect(() => {
    api('GET', null, null, PATH)
      .then((d) => { setSaved(d); setMethods(normalize(d.methods)); setCut(d.cut ?? '') })
      .catch((err) => setStatus({ type: 'error', text: `تعذّر تحميل الحسابات: ${err.message}` }))
  }, [])

  const dirty = methods && saved && (cut !== (saved.cut ?? '') || JSON.stringify(methods) !== JSON.stringify(normalize(saved.methods)))

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // After adding (or failing to save), bring the account into view and focus its first field.
  useEffect(() => {
    if (!focusId.current) return
    const el = document.getElementById(`method-${focusId.current}`)
    focusId.current = null
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el?.querySelector('select, input:not([type=checkbox])')?.focus({ preventScroll: true })
  })

  if (!methods) return <div className="admin-loading">{status.type === 'error' ? status.text : 'جارٍ تحميل الحسابات…'}</div>

  const countries = [...new Map(methods.filter((m) => m.country).map((m) => [m.country, m.flag])).entries()]
  const shown = methods.filter((m) => !filter || m.country === filter)

  const update = (fn) => { setStatus({ type: 'idle' }); setMethods(fn) }
  const change = (id, next) => update((list) => list.map((x) => (x.id === id ? next : x)))
  const move = (id, dir) => update((list) => {
    // Swap with the neighbour that is visible in the current filter.
    const visible = list.filter((m) => !filter || m.country === filter)
    const pos = visible.findIndex((m) => m.id === id)
    const other = visible[pos + dir]
    if (!other) return list
    const a = list.findIndex((m) => m.id === id)
    const b = list.findIndex((m) => m.id === other.id)
    const next = [...list]
    ;[next[a], next[b]] = [next[b], next[a]]
    return next
  })
  const remove = (m) => {
    if (!confirm(`حذف "${m.title || 'هذا الحساب'}"؟`)) return
    update((list) => list.filter((x) => x.id !== m.id))
  }
  const add = () => {
    const m = blank(filter)
    update((list) => {
      // Put it right after the last account of the same country, so countries stay together.
      const lastSame = filter ? list.findLastIndex((x) => x.country === filter) : -1
      return lastSame === -1 ? [...list, m] : [...list.slice(0, lastSame + 1), m, ...list.slice(lastSame + 1)]
    })
    setFocusId(m.id)
  }

  const loadDefaults = () => {
    if (!confirm('بدك تستبدل كل الحسابات هون بالنصوص الجاهزة؟ (سعر القص بيضل زي ما هو، وما بيتغير إشي على الموقع إلا لما تضغط حفظ)')) return
    update(() => normalize(defaults.methods))
    setFilter('')
  }

  const save = async () => {
    const bad = methods.find(problemOf)
    if (bad) {
      setShowErrors(true)
      if (filter && bad.country !== filter) setFilter('')
      setFocusId(bad.id)
      setStatus({ type: 'error', text: `في حساب ناقص: ${problemOf(bad)}` })
      return
    }
    setStatus({ type: 'saving' })
    try {
      const d = await api('PUT', password, { cut, methods }, PATH)
      setSaved(d); setMethods(normalize(d.methods)); setCut(d.cut ?? ''); setShowErrors(false)
      setStatus({ type: 'success', text: 'تم حفظ الحسابات، وبتظهر على الموقع خلال ثواني.' })
    } catch (err) {
      if (/كلمة السر/.test(err.message)) onLogout()
      setStatus({ type: 'error', text: err.message })
    }
  }

  const visibleCount = methods.filter((m) => m.active).length

  return (
    <div className="admin-body container">
      <div className="admin-card">
        <div className="admin-card-head">
          <div>
            <h1>حسابات التحويل</h1>
            <p>آخر حفظ: {saved?.updatedAt ? dateTimeFmt.format(new Date(saved.updatedAt)) : '—'} · ظاهر {visibleCount} من {methods.length}</p>
          </div>
          <div className="admin-head-actions">
            <button type="button" className="button button-outline-dark" onClick={loadDefaults}>
              <RotateCcw size={16} /> تحميل النصوص الجاهزة
            </button>
            <button type="button" className="button button-ghost-dark" onClick={add}>
              <Plus size={17} /> إضافة حساب{filter && ` في ${filter}`}
            </button>
          </div>
        </div>

        <label className="global-cut">سعر القص (بيظهر على كل الحسابات)
          <input value={cut} onChange={(e) => { setStatus({ type: 'idle' }); setCut(e.target.value) }} maxLength={80} placeholder="اكتبه زي ما بدك يظهر بالظبط" />
          <small>اتركه فاضي إذا ما بدك يظهر.</small>
        </label>

        <div className="country-chips" role="group" aria-label="عرض حسب الدولة">
          <button type="button" aria-pressed={!filter} onClick={() => setFilter('')}>الكل <small>({methods.length})</small></button>
          {countries.map(([name, flag]) => (
            <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
              <span aria-hidden="true">{flag}</span> {name} <small>({methods.filter((m) => m.country === name).length})</small>
            </button>
          ))}
        </div>

        <p className="admin-hint">
          اختر دولة من فوق لتشوف حساباتها بس، و"إضافة حساب" بتضيف حساب جديد بنفس الدولة.
          الحساب اللي مش ظاهر بضل محفوظ هون بس ما بيطلع للزبائن.
        </p>

        <div className="method-list">
          {shown.map((m, i) => (
            <MethodEditor
              key={m.id} method={m} first={i === 0} last={i === shown.length - 1}
              invalid={showErrors && problemOf(m)}
              onChange={(next) => change(m.id, next)} onMove={(dir) => move(m.id, dir)} onRemove={() => remove(m)}
            />
          ))}
          {!shown.length && <p className="admin-hint">ما في حسابات هون.</p>}
        </div>

        <button type="button" className="button button-ghost-dark admin-add" onClick={add}>
          <Plus size={17} /> إضافة حساب{filter && ` في ${filter}`}
        </button>
      </div>

      <div className="admin-savebar">
        <div className={`admin-status ${status.type}`} role="status">
          {status.type === 'success' && <Check size={18} />}
          {status.type === 'error' && <AlertTriangle size={18} />}
          {status.text || (dirty ? 'في تعديلات ما انحفظت' : 'كل التعديلات محفوظة')}
        </div>
        <button className="button button-large" onClick={save} disabled={status.type === 'saving' || !dirty}>
          <Save size={18} /> {status.type === 'saving' ? 'جارٍ الحفظ…' : 'حفظ الحسابات'}
        </button>
      </div>
    </div>
  )
}
