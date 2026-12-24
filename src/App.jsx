import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowUpDown, ArrowUpLeft, Banknote, Check, ChevronDown,
  Clock3, Headphones, Landmark, Mail, MapPin, Menu, Phone, ShieldCheck,
  CreditCard, X, Zap, Send, Globe2, HandCoins, MessageCircle, BriefcaseBusiness,
} from 'lucide-react'
import logoMark from './assets/logo-mark.png'
import Transfers from './Transfers'
import { BASES, CODES, CURRENCIES, convert, formatRate, manualQuote, officialRate, useManualRates, useOfficialRates } from './rates'

const NAV = [
  ['الرئيسية', '#home'],
  ['حساباتنا', '#transfers'],
  ['خدماتنا', '#services'],
  ['أسعار العملات', '#rates'],
  ['من نحن', '#about'],
  ['تواصل معنا', '#contact'],
]

const SERVICES = [
  [Banknote, 'صرف العملات الأجنبية', 'أسعار واضحة وتنفيذ دقيق لمعاملاتك اليومية.'],
  [Send, 'التحويلات المالية', 'تحويلات محلية ودولية بخطوات سهلة وآمنة.'],
  [HandCoins, 'الحوالات واستلام الأموال', 'استلم أو أرسل حوالاتك بثقة وخصوصية.'],
  [BriefcaseBusiness, 'خدمات الشركات والتجار', 'حلول مرنة تدعم حركة أعمالك المالية.'],
  [Landmark, 'التحويلات البنكية', 'تنسيق موثوق للمعاملات والتحويلات البنكية.'],
  [CreditCard, 'الدفع الإلكتروني', 'ادفع واستلم إلكترونياً بسرعة وأمان، أينما كنت.'],
]

const WHY = [
  [ShieldCheck, 'الأمان والموثوقية', 'نهتم بخصوصية معاملاتك ووضوح كل تفاصيلها.'],
  [Zap, 'سرعة تنفيذ المعاملات', 'إجراءات بسيطة تساعدك على إتمام ما تحتاجه بكفاءة.'],
  [Check, 'أسعار واضحة وشفافة', 'نعرض لك الصورة بوضوح قبل أن تبدأ.'],
  [Headphones, 'خدمة عملاء متميزة', 'فريق قريب منك للإجابة عن استفساراتك.'],
]

const STEPS = [
  ['اختر الخدمة التي تحتاجها', 'تصفح خدماتنا وحدد ما يناسب احتياجك.'],
  ['تواصل معنا', 'أرسل تفاصيل معاملتك، وسيرشدك فريقنا للخطوة التالية.'],
  ['استلم أموالك بأمان', 'تابع معاملتك واستلمها بسهولة واطمئنان.'],
]

const FAQS = [
  ['كيف يمكنني معرفة سعر الصرف؟', 'تُعرض الأسعار الاسترشادية في هذه الصفحة، ولتأكيد السعر المتاح لمعاملتك تواصل مع فريقنا قبل التنفيذ.'],
  ['ما المستندات المطلوبة للتحويل؟', 'تختلف المتطلبات بحسب نوع الحوالة والجهة المستفيدة. سيوضح لك فريقنا المستندات المطلوبة قبل البدء.'],
  ['كم تستغرق الحوالة الدولية؟', 'تتباين مدة التنفيذ حسب الوجهة والبنوك الوسيطة. سنشاركك المدة التقديرية عند تقديم طلبك.'],
  ['هل أسعار الصرف محدثة مباشرة؟', 'السعر الرسمي للبنك المركزي يتحدّث تلقائياً، وأسعار الشراء والبيع لدينا يحدّثها فريقنا خلال اليوم. لتأكيد السعر النهائي لمعاملتك تواصل معنا.'],
]

const CONTACT = {
  email: 'dtop57017@gmail.com',
  whatsapp: '972567000883',
  phones: [
    { tel: '+972567000883', label: '+972 56 700 0883' },
    { tel: '+32468133331', label: '+32 468 13 33 31' },
  ],
  address: 'شارع الوحدة، غزة',
  landmark: 'بجوار مطعم الجرجاوي القديم',
  map: 'https://www.google.com/maps/search/?api=1&query=%D8%B4%D8%A7%D8%B1%D8%B9+%D8%A7%D9%84%D9%88%D8%AD%D8%AF%D8%A9+%D8%BA%D8%B2%D8%A9',
}

const TICKER = ['نحو تجربة مالية أكثر وضوحاً', 'أسعار شفافة', 'خدمة موثوقة', 'حلول لك ولأعمالك', 'دفع إلكتروني آمن', 'تحويلات محلية ودولية', 'دعم شخصي في كل خطوة']

const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const dateFmt = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })

function Brand() {
  return (
    <a className="brand" href="#home" aria-label="الدولار توب للصرافة والدفع الإلكتروني - الرئيسية">
      <img className="brand-mark" src={logoMark} alt="" width="48" height="48" />
      <span className="brand-text"><b>الدولار توب</b><small>للصرافة والدفع الإلكتروني</small></span>
    </a>
  )
}

function Eyebrow({ children, light }) {
  return <p className={`eyebrow ${light ? 'light' : ''}`}><span aria-hidden="true" />{children}</p>
}

function CurrencySelect({ value, onChange, label }) {
  return (
    <label className="currency-select">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {CODES.map((c) => <option key={c} value={c}>{CURRENCIES[c].flag} {c}</option>)}
      </select>
      <ChevronDown size={14} aria-hidden="true" />
    </label>
  )
}

const SOURCE_LABEL = { manual: 'سعر الدولار توب', official: 'السعر الرسمي للبنك المركزي' }

function Converter({ manual, official }) {
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('ILS')
  const [amount, setAmount] = useState('1000')
  const value = parseFloat(amount.replace(/,/g, '')) || 0
  const quote = convert(manual, official, value, from, to)
  const waiting = quote.source === 'none' && official.status === 'loading'
  const swap = () => { setFrom(to); setTo(from) }

  return (
    <div className="rate-card">
      <div className="card-top">
        <span>محوّل العملات</span>
        <span className="badge"><i aria-hidden="true" />{manual.demo ? 'أسعار تجريبية' : 'أسعار اليوم'}</span>
      </div>
      <div className="amount">
        <label htmlFor="send-amount">أنت ترسل</label>
        <div className="amount-row">
          <input
            id="send-amount" size="1" dir="ltr" inputMode="decimal" autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
          />
          <CurrencySelect value={from} onChange={setFrom} label="عملة الإرسال" />
        </div>
      </div>
      <div className="swap">
        <span />
        <button type="button" onClick={swap} aria-label="تبديل العملتين"><ArrowUpDown size={16} /></button>
        <span />
      </div>
      <div className="amount receive">
        <span className="amount-label">المستلم يحصل على</span>
        <div className="amount-row">
          <output dir="ltr" htmlFor="send-amount" aria-live="polite">
            {quote.value === undefined ? (waiting ? '…' : '—') : money.format(quote.value)}
          </output>
          <CurrencySelect value={to} onChange={setTo} label="عملة الاستلام" />
        </div>
      </div>
      <div className="rate-footer">
        <span>{SOURCE_LABEL[quote.source] ?? 'سعر استرشادي'}</span>
        <b dir="ltr">{quote.rate ? `1 ${from} = ${formatRate(quote.rate)} ${to}` : '—'}</b>
      </div>
      <a className="button button-block" href="#contact">اطلب هذا السعر <ArrowLeft size={17} /></a>
    </div>
  )
}

function RatesPanel({ manual, official }) {
  const [base, setBase] = useState(BASES[0])
  const rows = CODES.filter((c) => c !== base && (manualQuote(manual, base, c, official) || official.status !== 'error'))
  const officialNote = {
    loading: 'جارٍ تحميل السعر الرسمي…',
    ready: `السعر الرسمي: ${official.date ? dateFmt.format(new Date(official.date)) : ''}`,
    error: 'تعذّر تحميل السعر الرسمي حالياً',
  }[official.status]

  return (
    <div className="rates-panel">
      <div className="rates-panel-head">
        <div>
          <h3>أسعار العملات مقابل {CURRENCIES[base].name}</h3>
          <p>
            <span className="pulse" aria-hidden="true" />
            {officialNote} · أسعارنا: {dateTimeFmt.format(new Date(manual.updatedAt))}{manual.demo && ' (تجريبية)'}
          </p>
        </div>
        <Clock3 size={20} aria-hidden="true" />
      </div>
      <div className="base-tabs" role="group" aria-label="العملة الأساسية">
        {BASES.map((b) => (
          <button key={b} type="button" aria-pressed={b === base} onClick={() => setBase(b)}>
            <span aria-hidden="true">{CURRENCIES[b].flag}</span> {CURRENCIES[b].tab ?? CURRENCIES[b].name}
          </button>
        ))}
      </div>
      <table className="rate-table">
        <thead>
          <tr><th scope="col">العملة</th><th scope="col">السعر الرسمي</th><th scope="col">نشتري</th><th scope="col">نبيع</th></tr>
        </thead>
        <tbody>
          {rows.map((code) => {
            const q = manualQuote(manual, base, code, official)
            const off = officialRate(official, base, code)
            return (
              <tr key={code}>
                <th scope="row">
                  <span className="currency-name">
                    <span className="flag" aria-hidden="true">{CURRENCIES[code].flag}</span>
                    <span><span className="currency-label">{CURRENCIES[code].name}</span><small dir="ltr">{code}</small></span>
                  </span>
                </th>
                <td dir="ltr" className="official">{off === undefined && official.status === 'loading' ? <span className="skeleton" /> : formatRate(off)}</td>
                <td dir="ltr">{formatRate(q?.buy)}</td>
                <td dir="ltr">{formatRate(q?.sell)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="disclaimer">
        السعر الرسمي هو السعر التمثيلي المنشور من بنك إسرائيل ويتحدّث تلقائياً.
        أسعار الشراء والبيع هي أسعار الدولار توب{manual.demo ? ' (حالياً أرقام تجريبية)' : ''}، ويرجى التواصل لتأكيد السعر النهائي لمعاملتك.
      </p>
    </div>
  )
}

export default function App() {
  const [menu, setMenu] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const [sent, setSent] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const year = useMemo(() => new Date().getFullYear(), [])
  const official = useOfficialRates()
  const manual = useManualRates()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menu) return
    const onKey = (e) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  const closeMenu = () => setMenu(false)
  // The form has no backend: it opens WhatsApp with the message ready, so it reaches the team for sure.
  const submit = (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const text = [
      `مرحباً، أنا ${f.get('name')}`,
      `رقم الهاتف: ${f.get('phone')}`,
      f.get('email') ? `البريد: ${f.get('email')}` : null,
      '',
      f.get('message'),
    ].filter((line) => line !== null).join('\n')
    window.open(`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
    setSent(true)
    e.currentTarget.reset()
  }

  return <>
    <a className="skip-link" href="#main">تخطَّ إلى المحتوى</a>

    <header className={`nav-wrap ${scrolled || menu ? 'is-scrolled' : ''}`}>
      <nav className="nav container" aria-label="القائمة الرئيسية">
        <Brand />
        <div id="nav-links" className={`nav-links ${menu ? 'open' : ''}`}>
          {NAV.map(([label, href]) => <a href={href} onClick={closeMenu} key={href}>{label}</a>)}
          <a className="button nav-mobile-cta" href="#contact" onClick={closeMenu}>ابدأ معاملتك <ArrowLeft size={16} /></a>
        </div>
        <a className="button nav-cta" href="#contact">ابدأ معاملتك <ArrowLeft size={16} /></a>
        <button className="menu" onClick={() => setMenu(!menu)} aria-label={menu ? 'إغلاق القائمة' : 'فتح القائمة'} aria-expanded={menu} aria-controls="nav-links">
          {menu ? <X /> : <Menu />}
        </button>
      </nav>
    </header>

    <main id="main">
      <section id="home" className="hero">
        <div className="hero-bg" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <Eyebrow light>شركة الدولار توب للصرافة والدفع الإلكتروني</Eyebrow>
            <h1>حوّل أموالك بثقة،<br /><em>وبأفضل تجربة.</em></h1>
            <p className="hero-text">صرافة وتحويل أموال ودفع إلكتروني بخدمة تجمع بين السرعة والأمان والشفافية.</p>
            <div className="hero-actions">
              <a className="button button-large" href="#contact">ابدأ التحويل الآن <ArrowLeft size={18} /></a>
              <a className="button button-ghost button-large" href="#transfers">حساباتنا <ArrowUpLeft size={18} /></a>
            </div>
            <ul className="trust-row">
              <li><ShieldCheck /> معاملات آمنة</li>
              <li><Zap /> تنفيذ سريع</li>
              <li><Headphones /> دعم شخصي</li>
            </ul>
          </div>
          <div className="exchange-visual">
            <Converter manual={manual} official={official} />
            <div className="mini-card" aria-hidden="true">
              <span className="mini-icon"><Globe2 /></span>
              <span><small>وجهات عالمية</small><b>تحويلات بلا تعقيد</b></span>
            </div>
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...TICKER, ...TICKER].map((t, i) => <span key={i}>{t}<i /></span>)}
        </div>
      </div>

      <Transfers whatsapp={CONTACT.whatsapp} Eyebrow={Eyebrow} />

      <section id="services" className="section container">
        <div className="section-head">
          <div><Eyebrow>ما نقدمه لك</Eyebrow><h2>خدمات مالية تلبي<br />احتياجاتك</h2></div>
          <p>صُممت خدماتنا لتجعل إدارة معاملاتك المالية أكثر سهولة ووضوحاً، في كل خطوة.</p>
        </div>
        <div className="services-grid">
          {SERVICES.map(([Icon, title, text], i) => (
            <article className="service-card" key={title}>
              <div className="service-top">
                <div className="icon-box"><Icon size={24} /></div>
                <span className="service-num" dir="ltr">0{i + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              <a href="#contact" aria-label={`اعرف المزيد عن ${title}`}>اعرف المزيد <ArrowLeft size={16} /></a>
            </article>
          ))}
        </div>
      </section>

      <section id="rates" className="rates-section">
        <div className="container rates-grid">
          <div className="rates-copy">
            <Eyebrow light>أسعار بشفافية</Eyebrow>
            <h2>أسعار العملات<br /><em>بكل وضوح.</em></h2>
            <p>نعرض لك السعر الرسمي للبنك المركزي بجانب أسعار الشراء والبيع لدينا، بالشيكل والدينار والجنيه المصري والدولار.</p>
            <a href="#contact" className="outline-button">تواصل لتأكيد السعر <ArrowLeft size={17} /></a>
          </div>
          <RatesPanel manual={manual} official={official} />
        </div>
      </section>

      <section className="section container">
        <div className="section-head centered">
          <Eyebrow>قيمتنا المضافة</Eyebrow>
          <h2>لماذا الدولار توب؟</h2>
        </div>
        <div className="why-grid">
          {WHY.map(([Icon, t, d]) => (
            <div className="why" key={t}>
              <span className="why-icon"><Icon /></span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="steps">
        <div className="container">
          <div className="section-head">
            <div><Eyebrow>كيف نعمل</Eyebrow><h2>خطوات بسيطة،<br />وتجربة أسهل</h2></div>
            <p>كل ما تحتاجه في مسار واضح ومباشر، من أول تواصل حتى إتمام معاملتك.</p>
          </div>
          <ol className="step-grid">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <span className="step-num" dir="ltr">0{i + 1}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="about" className="section about container">
        <div className="about-art" aria-hidden="true">
          <div className="about-panel">
            <span>الدولار توب</span>
            <b>ثقةٌ<br />في كل معاملة.</b>
            <img className="about-watermark" src={logoMark} alt="" />
          </div>
          <div className="about-note"><Check /> ملتزمون بتجربة أوضح</div>
        </div>
        <div className="about-copy">
          <Eyebrow>عن الدولار توب</Eyebrow>
          <h2>شريكك الموثوق في عالم الخدمات المالية</h2>
          <p>في شركة الدولار توب للصرافة والدفع الإلكتروني، نؤمن أن التعاملات المالية الجيدة تبدأ بالاستماع والفهم. لهذا نعمل على تقديم خدمات صرافة وتحويل أموال بلمسة إنسانية واضحة، مع إتاحة المساحة لفريقنا لشرح الخيارات المناسبة لك.</p>
          <a className="text-link" href="#contact">تعرّف علينا أكثر <ArrowLeft size={18} /></a>
        </div>
      </section>

      <section className="faq-section">
        <div className="container faq-grid">
          <div>
            <Eyebrow>مساعدتك تهمنا</Eyebrow>
            <h2>أسئلة شائعة</h2>
            <p>لم تجد إجابتك؟ فريقنا جاهز لمساعدتك مباشرة.</p>
            <a className="text-link" href="#contact">تواصل مع الفريق <ArrowLeft size={18} /></a>
          </div>
          <div className="accordion">
            {FAQS.map(([q, a], i) => {
              const open = openFaq === i
              return (
                <div className={`faq ${open ? 'active' : ''}`} key={q}>
                  <h3>
                    <button id={`faq-q-${i}`} onClick={() => setOpenFaq(open ? -1 : i)} aria-expanded={open} aria-controls={`faq-a-${i}`}>
                      {q}<ChevronDown aria-hidden="true" />
                    </button>
                  </h3>
                  <div id={`faq-a-${i}`} className="faq-body" role="region" aria-labelledby={`faq-q-${i}`} hidden={!open}>
                    <p>{a}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section id="contact" className="contact section container">
        <div className="contact-copy">
          <Eyebrow>لنبقَ على تواصل</Eyebrow>
          <h2>نحن هنا لخدمتك</h2>
          <p>تواصل معنا اليوم، وسنساعدك في اختيار الخطوة المناسبة.</p>
          <div className="contact-list">
            <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer"><span className="contact-icon"><MessageCircle /></span><span><small>واتساب</small><bdi dir="ltr">{CONTACT.phones[0].label}</bdi></span></a>
            <div className="contact-phones"><span className="contact-icon"><Phone /></span><span><small>الهاتف</small>{CONTACT.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}><bdi dir="ltr">{p.label}</bdi></a>)}</span></div>
            <a href={`mailto:${CONTACT.email}`}><span className="contact-icon"><Mail /></span><span><small>البريد الإلكتروني</small><bdi>{CONTACT.email}</bdi></span></a>
            <a href={CONTACT.map} target="_blank" rel="noreferrer"><span className="contact-icon"><MapPin /></span><span><small>العنوان</small>{CONTACT.address}<span className="contact-sub">{CONTACT.landmark}</span></span></a>
          </div>
        </div>
        <form className="contact-form" onSubmit={submit}>
          <h3>أرسل لنا رسالة</h3>
          <p className="form-sub">رسالتك بتوصلنا مباشرة على واتساب.</p>
          <div className="form-grid">
            <label>الاسم<input name="name" required autoComplete="name" placeholder="الاسم الكامل" /></label>
            <label>رقم الهاتف<input name="phone" required type="tel" autoComplete="tel" dir="ltr" placeholder="+972 5X XXX XXXX" /></label>
          </div>
          <label>البريد الإلكتروني <span className="optional">(اختياري)</span><input name="email" type="email" autoComplete="email" dir="ltr" placeholder="name@example.com" /></label>
          <label>كيف يمكننا مساعدتك؟<textarea name="message" required rows="4" placeholder="اكتب رسالتك هنا" /></label>
          {sent && <p className="success" role="status"><Check size={18} /> فتحنا لك واتساب والرسالة جاهزة. اضغط إرسال هناك حتى توصلنا.</p>}
          <button className="button button-large button-block" type="submit"><MessageCircle size={18} /> إرسال عبر واتساب</button>
        </form>
      </section>
    </main>

    <footer>
      <div className="container footer-grid">
        <div>
          <Brand />
          <p>شركة الدولار توب للصرافة والدفع الإلكتروني. حلول مالية مصممة لتمنحك تجربة أكثر وضوحاً وثقة.</p>
        </div>
        <nav aria-label="روابط سريعة"><h4>روابط سريعة</h4>{NAV.slice(0, 5).map(([t, h]) => <a href={h} key={h}>{t}</a>)}</nav>
        <div><h4>الخدمات</h4><a href="#services">صرف العملات</a><a href="#services">التحويلات المالية</a><a href="#services">خدمات الشركات</a><a href="#services">الدفع الإلكتروني</a></div>
        <div><h4>تواصل معنا</h4>{CONTACT.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}><bdi dir="ltr">{p.label}</bdi></a>)}<a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><a href={CONTACT.map} target="_blank" rel="noreferrer">{CONTACT.address}</a></div>
      </div>
      <div className="container copyright">© {year} شركة الدولار توب للصرافة والدفع الإلكتروني. جميع الحقوق محفوظة.</div>
    </footer>

    <a className="whatsapp" href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer" aria-label="تواصل عبر واتساب"><MessageCircle /></a>
  </>
}
