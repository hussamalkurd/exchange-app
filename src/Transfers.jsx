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

const EMOJI = /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\uFE0F|\u20E3|\u200D/gu
/** Plain words only: no emojis, markup, tatweel or quotes. */
const bare = (s) => s.replace(/[0-9#]\uFE0F?\u20E3/gu, '').replace(EMOJI, '').replace(/[*`_~"ـ]/g, '').replace(/\s+/g, ' ').trim()
const isDivider = (line) => line.trim().length > 2 && /^[━─═╔╗╚╝║\-_=•.\s]+$/.test(bare(line) || '━━━')
const isHeading = (line) => /^\W*\*[^*]+\*\W*$/u.test(line.trim()) && bare(line).length <= 45 && !COPYABLE.test(bare(line))
const ACCOUNT_LABEL = /(اسم|الاسم|المستلم|المستفيد|صاحب|البنك|رقم|الرقم|IBAN|الآيبان|SWIFT|BIC|RIB|CCP|RIP|Account|Bank|Cash App|المستخدم|المستعار|رابط|البطاقة|بيانات الحساب)/i

/**
 * Turns the account text into blocks: headings, dividers, account fields (label + value with copy),
 * and normal lines. The text itself stays as the admin wrote it.
 */
function parse(text, title) {
  const lines = text.split('\n').map((l) => l.trimEnd())
  const blocks = []
  const titleBare = bare(title)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const plain = bare(line)
    if (!plain && !isDivider(line)) { if (blocks.length && blocks.at(-1).type !== 'gap') blocks.push({ type: 'gap' }); continue }
    if (isDivider(line)) { if (blocks.length) blocks.push({ type: 'divider' }); continue }

    // A label alone on its line ("👤 اسم صاحب الحساب:") followed by its value.
    const next = lines[i + 1]
    if (plain.endsWith(':') && next && bare(next) && !bare(next).endsWith(':') && !isDivider(next) && ACCOUNT_LABEL.test(plain)) {
      blocks.push({ type: 'field', label: plain.slice(0, -1), value: bare(next) })
      i++
      continue
    }

    const kv = plain.match(/^([^:]{1,30}):\s*(.+)$/)
    if (isHeading(line) && !(kv && ACCOUNT_LABEL.test(kv[1]))) {
      // The first heading usually repeats the card title.
      const first = !blocks.some((b) => b.type !== 'gap')
      if (first && (titleBare.includes(plain) || plain.includes(titleBare))) continue
      blocks.push({ type: 'heading', line })
      continue
    }

    const match = plain.match(COPYABLE)?.[0]
    if (match || (kv && ACCOUNT_LABEL.test(kv[1]))) {
      let label = kv ? kv[1] : plain.slice(0, plain.indexOf(match)).replace(/[–:\-\s]+$/, '')
      let value = kv ? kv[2] : plain.slice(plain.indexOf(match))
      // An unlabeled value right after a short heading ("بنك BBK" then the IBAN): the heading is its label.
      const prev = blocks.at(-1)
      if (!label && (prev?.type === 'heading' || (prev?.type === 'line' && bare(prev.line).length <= 30 && !bare(prev.line).includes(':')))) {
        label = bare(blocks.pop().line)
      }
      blocks.push({ type: 'field', label, value: value.trim() })
      continue
    }
    blocks.push({ type: 'line', line })
  }
  while (blocks.length && ['gap', 'divider'].includes(blocks.at(-1).type)) blocks.pop()
  return blocks
}

function FormattedText({ text, title }) {
  return (
    <div className="wa-text">
      {parse(text, title).map((b, i) => {
        if (b.type === 'gap') return <div key={i} className="wa-gap" />
        if (b.type === 'divider') return <hr key={i} className="wa-hr" />
        if (b.type === 'heading') return <h4 key={i} className="wa-h" dir="auto"><Inline text={b.line} /></h4>
        if (b.type === 'field') {
          return (
            <div key={i} className="wa-field">
              {b.label && <span className="wa-label">{b.label}</span>}
              <div className="wa-value">
                <bdi dir="auto">{b.value}</bdi>
                <CopyButton value={b.value} />
              </div>
            </div>
          )
        }
        return <p key={i} dir="auto"><Inline text={b.line} /></p>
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
      <FormattedText text={textOf(method)} title={method.title} />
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
