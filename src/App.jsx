import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowUpDown, ArrowUpLeft, Banknote, Building2, Check, ChevronDown,
  Clock3, Headphones, Landmark, Mail, Menu, Phone, ShieldCheck,
  CreditCard, X, Zap, Send, Globe2, HandCoins, MessageCircle, BriefcaseBusiness,
} from 'lucide-react'
import logoMark from './assets/logo-mark.png'

const NAV = [
  ['الرئيسية', '#home'],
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

// Illustrative rates, quoted in Egyptian pounds (EGP) per one unit of the currency.
const RATES = [
  { flag: '🇺🇸', name: 'الدولار الأمريكي', code: 'USD', buy: 50.2, sell: 50.55 },
  { flag: '🇪🇺', name: 'اليورو', code: 'EUR', buy: 58.4, sell: 58.85 },
  { flag: '🇬🇧', name: 'الجنيه الإسترليني', code: 'GBP', buy: 68.15, sell: 68.7 },
  { flag: '🇸🇦', name: 'الريال السعودي', code: 'SAR', buy: 13.25, sell: 13.48 },
  { flag: '🇦🇪', name: 'الدرهم الإماراتي', code: 'AED', buy: 13.58, sell: 13.78 },
]
const LOCAL = { flag: '🇪🇬', code: 'EGP' }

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
  ['هل أسعار الصرف محدثة مباشرة؟', 'الأسعار في هذا العرض هي أمثلة توضيحية وليست أسعار سوق مباشرة. يرجى التواصل للحصول على سعر مؤكد.'],
]

const TICKER = ['نحو تجربة مالية أكثر وضوحاً', 'أسعار شفافة', 'خدمة موثوقة', 'حلول لك ولأعمالك', 'دفع إلكتروني آمن', 'تحويلات محلية ودولية', 'دعم شخصي في كل خطوة']

const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const rateFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })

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

function Converter() {
  const [code, setCode] = useState('USD')
  const [toLocal, setToLocal] = useState(true)
  const [amount, setAmount] = useState('1000')
  const rate = RATES.find((r) => r.code === code)
  const value = parseFloat(amount.replace(/,/g, '')) || 0
  // Customer sells foreign currency to us at our buy rate; buys it at our sell rate.
  const result = toLocal ? value * rate.buy : value / rate.sell
  const from = toLocal ? rate : LOCAL
  const to = toLocal ? LOCAL : rate
  const unit = toLocal ? `1 ${rate.code} = ${rateFmt.format(rate.buy)} EGP` : `1 EGP = ${rateFmt.format(1 / rate.sell)} ${rate.code}`

  const picker = (
    <label className="currency-select">
      <span className="sr-only">اختر العملة</span>
      <select value={code} onChange={(e) => setCode(e.target.value)}>
        {RATES.map((r) => <option key={r.code} value={r.code}>{r.flag} {r.code}</option>)}
      </select>
      <ChevronDown size={14} aria-hidden="true" />
    </label>
  )
  const local = <span className="currency-pill" dir="ltr">{LOCAL.flag} {LOCAL.code}</span>

  return (
    <div className="rate-card">
      <div className="card-top">
        <span>محوّل العملات</span>
        <span className="badge"><i aria-hidden="true" />أسعار توضيحية</span>
      </div>
      <div className="amount">
        <label htmlFor="send-amount">أنت ترسل</label>
        <div className="amount-row">
          <input
            id="send-amount" size="1" dir="ltr" inputMode="decimal" autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
          />
          {from === LOCAL ? local : picker}
        </div>
      </div>
      <div className="swap">
        <span />
        <button type="button" onClick={() => setToLocal(!toLocal)} aria-label="تبديل اتجاه التحويل"><ArrowUpDown size={16} /></button>
        <span />
      </div>
      <div className="amount receive">
        <span className="amount-label">المستلم يحصل على</span>
        <div className="amount-row">
          <output dir="ltr" htmlFor="send-amount" aria-live="polite">{money.format(result)}</output>
          {to === LOCAL ? local : picker}
        </div>
      </div>
      <div className="rate-footer">
        <span>سعر استرشادي</span>
        <b dir="ltr">{unit}</b>
      </div>
      <a className="button button-block" href="#contact">اطلب هذا السعر <ArrowLeft size={17} /></a>
    </div>
  )
}

export default function App() {
  const [menu, setMenu] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const [sent, setSent] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const year = useMemo(() => new Date().getFullYear(), [])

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
  const submit = (e) => { e.preventDefault(); setSent(true); e.currentTarget.reset() }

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
            <Eyebrow light>للصرافة والدفع الإلكتروني</Eyebrow>
            <h1>حوّل أموالك بثقة،<br /><em>وبأفضل تجربة.</em></h1>
            <p className="hero-text">صرافة وتحويل أموال ودفع إلكتروني بخدمة تجمع بين السرعة والأمان والشفافية.</p>
            <div className="hero-actions">
              <a className="button button-large" href="#contact">ابدأ التحويل الآن <ArrowLeft size={18} /></a>
              <a className="button button-ghost button-large" href="#rates">شاهد الأسعار <ArrowUpLeft size={18} /></a>
            </div>
            <ul className="trust-row">
              <li><ShieldCheck /> معاملات آمنة</li>
              <li><Zap /> تنفيذ سريع</li>
              <li><Headphones /> دعم شخصي</li>
            </ul>
          </div>
          <div className="exchange-visual">
            <Converter />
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
            <p>نمنحك رؤية واضحة قبل اتخاذ القرار. تواصل معنا لتأكيد السعر المتاح لمعاملتك.</p>
            <a href="#contact" className="outline-button">تواصل لتأكيد السعر <ArrowLeft size={17} /></a>
          </div>
          <div className="rates-panel">
            <div className="rates-panel-head">
              <div>
                <h3>أسعار العملات مقابل الجنيه المصري</h3>
                <p><span className="pulse" aria-hidden="true" />بيانات تجريبية توضيحية</p>
              </div>
              <Clock3 size={20} aria-hidden="true" />
            </div>
            <table className="rate-table">
              <thead><tr><th scope="col">العملة</th><th scope="col">نشتري</th><th scope="col">نبيع</th></tr></thead>
              <tbody>
                {RATES.map((r) => (
                  <tr key={r.code}>
                    <th scope="row">
                      <span className="currency-name">
                        <span className="flag" aria-hidden="true">{r.flag}</span>
                        <span>{r.name}<small dir="ltr">{r.code}</small></span>
                      </span>
                    </th>
                    <td dir="ltr">{money.format(r.buy)}</td>
                    <td dir="ltr">{money.format(r.sell)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="disclaimer">تنبيه: الأسعار أعلاه مثال توضيحي فقط، وليست أسعار سوق مباشرة أو عرضاً ملزماً.</p>
          </div>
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
          <p>هذه مساحة لتعريف عملائك بقصة الشركة ورسالتها وخبرتها الفعلية، بما يتوافق مع معلوماتك المعتمدة.</p>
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
            <a href="https://wa.me/00000000000"><span className="contact-icon"><MessageCircle /></span><span><small>واتساب</small><bdi dir="ltr">+00 000 000 000</bdi></span></a>
            <a href="tel:+00000000000"><span className="contact-icon"><Phone /></span><span><small>الهاتف</small><bdi dir="ltr">+00 000 000 000</bdi></span></a>
            <a href="mailto:info@example.com"><span className="contact-icon"><Mail /></span><span><small>البريد الإلكتروني</small><bdi>info@example.com</bdi></span></a>
            <div><span className="contact-icon"><Building2 /></span><span><small>الفرع وساعات العمل</small>أضف عنوان الفرع وساعات العمل المعتمدة</span></div>
          </div>
          <small className="placeholder-note">بيانات التواصل أعلاه placeholders ويجب استبدالها ببيانات الشركة المعتمدة.</small>
        </div>
        <form className="contact-form" onSubmit={submit}>
          <h3>أرسل لنا رسالة</h3>
          <p className="form-sub">نرد عادةً خلال ساعات العمل.</p>
          <div className="form-grid">
            <label>الاسم<input name="name" required autoComplete="name" placeholder="الاسم الكامل" /></label>
            <label>رقم الهاتف<input name="phone" required type="tel" autoComplete="tel" dir="ltr" placeholder="+00 000 000 000" /></label>
          </div>
          <label>البريد الإلكتروني<input name="email" required type="email" autoComplete="email" dir="ltr" placeholder="name@example.com" /></label>
          <label>كيف يمكننا مساعدتك؟<textarea name="message" required rows="4" placeholder="اكتب رسالتك هنا" /></label>
          {sent && <p className="success" role="status"><Check size={18} /> شكراً لتواصلك معنا. تم تسجيل رسالتك بنجاح.</p>}
          <button className="button button-large button-block" type="submit">إرسال الرسالة <ArrowLeft size={18} /></button>
        </form>
      </section>
    </main>

    <footer>
      <div className="container footer-grid">
        <div>
          <Brand />
          <p>شركة الدولار توب للصرافة والدفع الإلكتروني. حلول مالية مصممة لتمنحك تجربة أكثر وضوحاً وثقة.</p>
        </div>
        <nav aria-label="روابط سريعة"><h4>روابط سريعة</h4>{NAV.slice(0, 4).map(([t, h]) => <a href={h} key={h}>{t}</a>)}</nav>
        <div><h4>الخدمات</h4><a href="#services">صرف العملات</a><a href="#services">التحويلات المالية</a><a href="#services">خدمات الشركات</a><a href="#services">الدفع الإلكتروني</a></div>
        <div><h4>تواصل معنا</h4><a href="tel:+00000000000"><bdi dir="ltr">+00 000 000 000</bdi></a><a href="mailto:info@example.com">info@example.com</a></div>
      </div>
      <div className="container copyright">© {year} شركة الدولار توب للصرافة والدفع الإلكتروني. جميع الحقوق محفوظة.</div>
    </footer>

    <a className="whatsapp" href="https://wa.me/00000000000" aria-label="تواصل عبر واتساب"><MessageCircle /></a>
  </>
}
