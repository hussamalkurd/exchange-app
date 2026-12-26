import { Fragment, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, Copy, MessageCircle, Percent } from 'lucide-react'
import defaults from './data/default-transfers.js'
import { COPYABLE, textOf } from './data/transfer-text.js'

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

function CopyAllButton({ text }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked */ }
  }
  return (
    <button type="button" className={`button button-block copy-all ${copied ? 'done' : ''}`} onClick={copy}>
      {copied ? <Check size={17} /> : <Copy size={17} />} {copied ? 'تم نسخ الحساب' : 'نسخ الحساب كامل'}
    </button>
  )
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value.replace(/\s+/g, value.includes('://') ? '' : ' ').trim())
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* clipboard blocked: the text is still selectable */ }
  }
  return (
    <button type="button" className="copy-chip" onClick={copy} aria-label={`نسخ ${value}`} title="نسخ">
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  )
}

/** WhatsApp formatting: *bold*, `code`, ```code```. */
function Inline({ text }) {
  return text.split(/(\*[^*\n]+\*|`{1,3}[^`\n]+`{1,3})/).map((part, i) => {
    if (/^\*[^*]+\*$/.test(part)) return <strong key={i}>{part.slice(1, -1)}</strong>
    if (/^`+[^`]+`+$/.test(part)) return <code key={i} dir="ltr">{part.replace(/^`+|`+$/g, '')}</code>
    return <Fragment key={i}>{part}</Fragment>
  })
}

function FormattedText({ text }) {
  return (
    <div className="wa-text">
      {text.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="wa-gap" />
        const plain = line.replace(/[*`]/g, '')
        const copy = plain.match(COPYABLE)?.[0]
        return (
          <p key={i} dir="auto">
            <Inline text={line} />
            {copy && <CopyButton value={copy} />}
          </p>
        )
      })}
    </div>
  )
}

function MethodCard({ method, whatsapp }) {
  const message = `مرحباً، حوّلت عبر ${method.title} (${method.country}).\nاسم المرسل: \nالمبلغ: \nمرفق صورة الإشعار.`
  return (
    <article className="transfer-card">
      <header>
        <h3><span aria-hidden="true">{method.flag}</span> {method.title}</h3>
        {method.cut && <span className="cut-badge"><Percent size={14} aria-hidden="true" /> سعر القص: <b>{method.cut}</b></span>}
      </header>
      <FormattedText text={textOf(method)} />
      <CopyAllButton text={`${method.flag} ${method.title}\n\n${textOf(method)}`} />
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
