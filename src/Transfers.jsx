import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, Clock3, Copy, MessageCircle, Percent, Wallet } from 'lucide-react'
import defaults from './data/default-transfers.js'

const dateTimeFmt = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })

function useTransfers() {
  const [data, setData] = useState(defaults)
  useEffect(() => {
    const ctrl = new AbortController()
    fetch('/api/transfers', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => Array.isArray(d?.methods) && setData(d))
      .catch(() => {})
    return () => ctrl.abort()
  }, [])
  return data
}

/** "IBAN: TR58 0020 …" -> { label: 'IBAN', value: 'TR58 0020 …' }; a line without a label is all value. */
function splitLine(line) {
  const m = line.match(/^([^:\d]{1,30}):\s*(.+)$/)
  return m ? { label: m[1].trim(), value: m[2].trim() } : { label: '', value: line }
}

function DetailLine({ line }) {
  const { label, value } = splitLine(line)
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* clipboard blocked: the text is still selectable */ }
  }
  return (
    <li>
      <span className="detail-text">
        {label && <small>{label}</small>}
        <bdi dir="auto">{value}</bdi>
      </span>
      <button type="button" onClick={copy} aria-label={`نسخ ${value}`} title="نسخ">
        {copied ? <Check size={15} /> : <Copy size={15} />}
      </button>
    </li>
  )
}

function MethodCard({ method, whatsapp }) {
  const lines = method.details.split('\n').map((l) => l.trim()).filter(Boolean)
  const message = `مرحباً، حوّلت عبر ${method.title} (${method.country}).\nاسم المرسل: \nالمبلغ: \nمرفق صورة الإشعار.`
  return (
    <article className="transfer-card">
      <header>
        <h3>{method.title}</h3>
      </header>
      {lines.length > 0 && <ul className="transfer-details">{lines.map((l, i) => <DetailLine key={i} line={l} />)}</ul>}
      <dl className="transfer-meta">
        {method.cut && <div className="cut"><dt><Percent size={15} aria-hidden="true" /> سعر القص</dt><dd>{method.cut}</dd></div>}
        {method.min && <div><dt><Wallet size={15} aria-hidden="true" /> أقل مبلغ</dt><dd>{method.min}</dd></div>}
        {method.duration && <div><dt><Clock3 size={15} aria-hidden="true" /> التشييك والتسليم</dt><dd>{method.duration}</dd></div>}
      </dl>
      {method.notes && <p className="transfer-notes">{method.notes}</p>}
      <a className="button button-block transfer-cta" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
        <MessageCircle size={17} /> أرسل الإشعار عبر واتساب
      </a>
    </article>
  )
}

export default function Transfers({ whatsapp, Eyebrow }) {
  const data = useTransfers()
  const methods = useMemo(() => data.methods.filter((m) => m.active !== false), [data])
  const countries = useMemo(() => [...new Map(methods.map((m) => [m.country, m.flag])).entries()], [methods])
  const [country, setCountry] = useState('') // '' = all countries
  const groups = countries
    .filter(([name]) => !country || name === country)
    .map(([name, flag]) => ({ name, flag, items: methods.filter((m) => m.country === name) }))

  if (!methods.length) return null

  return (
    <section id="transfers" className="section transfers container">
      <div className="section-head">
        <div><Eyebrow>استقبال الحوالات</Eyebrow><h2>حساباتنا في<br />الدول</h2></div>
        <p>اختر الدولة اللي بتحوّل منها، حوّل على الحساب، وابعتلنا صورة الإشعار على واتساب.</p>
      </div>

      <div className="transfer-alert" role="note">
        <AlertTriangle size={20} aria-hidden="true" />
        <p>
          <b>ممنوع الاتصال على أرقام الحسابات.</b> لأي استفسار تواصل مع الدولار توب على واتساب فقط.
          الحسابات بتتغيّر باستمرار، تأكد منها قبل التحويل. آخر تحديث: {dateTimeFmt.format(new Date(data.updatedAt))}.
        </p>
      </div>

      <div className="country-chips" role="group" aria-label="الدولة">
        <button type="button" aria-pressed={!country} onClick={() => setCountry('')}>الكل <small>({methods.length})</small></button>
        {countries.map(([name, flag]) => (
          <button type="button" key={name} aria-pressed={country === name} onClick={() => setCountry(name)}>
            <span aria-hidden="true">{flag}</span> {name}
          </button>
        ))}
      </div>

      {groups.map((g) => (
        <div className="transfer-group" key={g.name}>
          <h3 className="transfer-group-title"><span aria-hidden="true">{g.flag}</span> {g.name} <small>({g.items.length})</small></h3>
          <div className="transfer-grid">
            {g.items.map((m) => <MethodCard key={m.id} method={m} whatsapp={whatsapp} />)}
          </div>
        </div>
      ))}
    </section>
  )
}
