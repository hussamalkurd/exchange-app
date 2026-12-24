import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Check, Plus, Save, Trash2 } from 'lucide-react'
import { api } from './adminApi'

const PATH = '/api/transfers'
const FIELDS = ['country', 'flag', 'title', 'details', 'min', 'duration', 'cut', 'notes']
const dateTimeFmt = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })

const blank = () => ({ id: `m${Date.now().toString(36)}`, country: '', flag: '', title: '', details: '', min: '', duration: '', cut: '', notes: '', active: true })
const normalize = (methods) => methods.map((m) => ({ ...blank(), ...Object.fromEntries(FIELDS.map((f) => [f, m[f] ?? ''])), id: m.id, active: m.active !== false }))

function MethodEditor({ method, index, count, onChange, onMove, onRemove }) {
  const set = (field) => (e) => onChange({ ...method, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const input = (field, label, props) => <label>{label}<input value={method[field]} onChange={set(field)} {...props} /></label>
  return (
    <div className={`method-editor ${method.active ? '' : 'inactive'}`}>
      <div className="method-editor-head">
        <b>{method.flag} {method.country || 'حساب جديد'}{method.title && ` – ${method.title}`}</b>
        <div className="method-actions">
          <label><input type="checkbox" checked={method.active} onChange={set('active')} /> ظاهر على الموقع</label>
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="تحريك لفوق"><ArrowUp size={15} /></button>
          <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="تحريك لتحت"><ArrowDown size={15} /></button>
          <button type="button" className="danger" onClick={onRemove}><Trash2 size={15} /> حذف</button>
        </div>
      </div>
      <div className="method-fields">
        {input('flag', 'العلم', { placeholder: '🇹🇷', maxLength: 16 })}
        {input('country', 'الدولة', { placeholder: 'تركيا', maxLength: 40 })}
        {input('title', 'طريقة التحويل', { placeholder: 'بنك كويت ترك – حساب دولار', maxLength: 80 })}
        <label className="wide">بيانات الحساب (كل معلومة بسطر، مثل IBAN: ...)
          <textarea rows="4" value={method.details} onChange={set('details')} maxLength={1500} dir="auto" />
        </label>
        <div className="row3">
          {input('cut', 'سعر القص', { placeholder: 'مثلاً 5٪', maxLength: 80 })}
          {input('min', 'أقل مبلغ', { placeholder: '200 دولار', maxLength: 80 })}
          {input('duration', 'مدة التشييك والتسليم', { placeholder: '24 ساعة', maxLength: 120 })}
        </div>
        <label className="wide">ملاحظات للزبون
          <textarea rows="2" value={method.notes} onChange={set('notes')} maxLength={1500} />
        </label>
      </div>
    </div>
  )
}

export default function TransfersEditor({ password, onLogout }) {
  const [saved, setSaved] = useState(null)
  const [methods, setMethods] = useState(null)
  const [status, setStatus] = useState({ type: 'idle' })

  useEffect(() => {
    api('GET', null, null, PATH)
      .then((d) => { setSaved(d); setMethods(normalize(d.methods)) })
      .catch((err) => setStatus({ type: 'error', text: `تعذّر تحميل الحسابات: ${err.message}` }))
  }, [])

  const dirty = methods && saved && JSON.stringify(methods) !== JSON.stringify(normalize(saved.methods))

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (!methods) return <div className="admin-loading">{status.type === 'error' ? status.text : 'جارٍ تحميل الحسابات…'}</div>

  const update = (fn) => { setStatus({ type: 'idle' }); setMethods(fn) }
  const change = (i, m) => update((list) => list.map((x, j) => (j === i ? m : x)))
  const move = (i, dir) => update((list) => {
    const next = [...list]
    ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
    return next
  })
  const remove = (i) => {
    if (!confirm(`حذف "${methods[i].title || 'هذا الحساب'}"؟`)) return
    update((list) => list.filter((_, j) => j !== i))
  }

  const save = async () => {
    const bad = methods.findIndex((m) => !m.country.trim() || !m.title.trim())
    if (bad !== -1) { setStatus({ type: 'error', text: `الحساب رقم ${bad + 1}: اكتب الدولة وطريقة التحويل` }); return }
    setStatus({ type: 'saving' })
    try {
      const d = await api('PUT', password, { methods }, PATH)
      setSaved(d); setMethods(normalize(d.methods))
      setStatus({ type: 'success', text: 'تم حفظ الحسابات، وبتظهر على الموقع خلال ثواني.' })
    } catch (err) {
      if (/كلمة السر/.test(err.message)) onLogout()
      setStatus({ type: 'error', text: err.message })
    }
  }

  const visible = methods.filter((m) => m.active).length

  return (
    <div className="admin-body container">
      <div className="admin-card">
        <div className="admin-card-head">
          <div>
            <h1>حسابات التحويل</h1>
            <p>آخر حفظ: {saved?.updatedAt ? dateTimeFmt.format(new Date(saved.updatedAt)) : '—'} · ظاهر {visible} من {methods.length}</p>
          </div>
        </div>
        <p className="admin-hint">
          عدّل الحساب أو بدّله واضغط حفظ. الحساب اللي مش ظاهر بضل محفوظ هون بس ما بيطلع للزبائن.
          الحسابات بتظهر على الموقع بنفس هالترتيب.
        </p>
        <div className="method-list">
          {methods.map((m, i) => (
            <MethodEditor
              key={m.id} method={m} index={i} count={methods.length}
              onChange={(next) => change(i, next)} onMove={(dir) => move(i, dir)} onRemove={() => remove(i)}
            />
          ))}
        </div>
        <button type="button" className="button button-ghost-dark admin-add" onClick={() => update((list) => [...list, blank()])}>
          <Plus size={17} /> إضافة حساب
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
