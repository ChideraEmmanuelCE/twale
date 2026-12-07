import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown, Clock3,
  LockKeyhole, MapPin, Menu, Package, PackageCheck, QrCode, ShieldCheck,
  Truck, X, Zap, Navigation, CircleCheck, ClipboardCheck, Boxes
} from 'lucide-react'
import './styles.css'

const cities = ['Lagos', 'Ibadan', 'Ogun State', 'Other']
const businessTypes = ['Food', 'Fashion', 'Beauty', 'Electronics', 'Home & lifestyle', 'Other']
const volumes = ['1–10', '11–30', '31–100', '100+']
const problems = [
  { icon: Package, title: 'Packages disappear. Nobody knows where they went.', body: 'When a delivery goes missing, you need more than a rider’s promise. You need a record of every handover.' },
  { icon: LockKeyhole, title: 'Your customers’ details should stay yours.', body: 'A delivery partner should not walk away with your customer list. Personal contact details stay protected.' },
  { icon: Navigation, title: '“Where is my order?” should be easy to answer.', body: 'Give customers a tracking link and a clear delivery trail instead of chasing riders for updates.' },
  { icon: ClipboardCheck, title: 'Every handover needs proof.', body: 'A unique QR trail and one-time delivery confirmation help create a clear record from pickup to drop-off.' }
]
const steps = [
  { number: '01', title: 'Register your business', body: 'Tell us what you send, where you operate and how often you deliver.' },
  { number: '02', title: 'Create a delivery', body: 'Add the pickup and drop-off details. Your delivery gets a unique tracking reference.' },
  { number: '03', title: 'Track every movement', body: 'Follow the package through its delivery journey and keep your customer in the loop.' },
  { number: '04', title: 'Confirm. Keep the proof.', body: 'Your customer confirms receipt with a one-time code. The delivery record stays with you.' }
]
const segments = [
  { code: '01', title: 'Fashion & clothing', body: 'Boutiques, tailors and online sellers', visual: 'fashion' },
  { code: '02', title: 'Food & catering', body: 'Meal preps, chefs and caterers', visual: 'food' },
  { code: '03', title: 'Beauty & skincare', body: 'Cosmetics and beauty supply stores', visual: 'beauty' },
  { code: '04', title: 'Home & lifestyle', body: 'Furniture, décor and gift stores', visual: 'home' }
]
function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [faqOpen, setFaqOpen] = useState<number | null>(0)
  const [submitted, setSubmitted] = useState(false)
  const [city, setCity] = useState('Lagos')
  const [businessType, setBusinessType] = useState('')
  const [volume, setVolume] = useState('')
  const [otherCity, setOtherCity] = useState('')
  const [form, setForm] = useState({ business: '', owner: '', phone: '' })
  const [errors, setErrors] = useState<string[]>([])
  const scrollToWaitlist = () => {
    setMenuOpen(false)
    document.getElementById('waitlist')?.scrollIntoView({ behavior: 'smooth' })
  }
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const missing = [!form.business.trim() && 'Business name', !form.owner.trim() && 'Owner name', !/^\+?[0-9\s()-]{8,}$/.test(form.phone) && 'Valid phone number', city === 'Other' && !otherCity.trim() && 'City'].filter(Boolean) as string[]
    setErrors(missing)
    if (missing.length) return
    setSubmitted(true)
  }
  const faqs = [
    ['What is Twale?', 'Twale is a delivery platform built for Nigerian businesses. It helps businesses track packages, keep customer contact details private and confirm deliveries with a clear record.'],
    ['Where is Twale launching first?', 'Twale is onboarding businesses in Lagos, Ibadan and Ogun State first. You can still register your interest if your business is somewhere else.'],
    ['Do I have to pay to join the waitlist?', 'No. Joining the early-access waitlist is free and does not commit you to using the service.'],
    ['How does proof of delivery work?', 'Each package has a unique tracking trail. At the destination, the recipient confirms delivery with a one-time code, creating a record of receipt.'],
    ['Is cargo insurance included?', 'Optional cargo insurance is offered at registration. The applicable cover and terms will be explained during business onboarding.']
  ]
  return <div className="site-shell">
    <div className="announcement"><span className="announcement-dot"/> SME EARLY ACCESS <span className="announcement-divider"/> LIMITED ONBOARDING SPOTS <a href="#waitlist">Get early access <ArrowUpRight size={13}/></a></div>
    <header className="site-header">
      <a className="brand" href="#top" aria-label="Twale home"><img src="https://twale.ng/logo-white.png" alt="Twale"/></a>
      <nav className={menuOpen ? 'main-nav open' : 'main-nav'}>
        <a href="#how" onClick={()=>setMenuOpen(false)}>How it works</a>
        <a href="#features" onClick={()=>setMenuOpen(false)}>Why Twale</a>
        <a href="#businesses" onClick={()=>setMenuOpen(false)}>Who it's for</a>
        <a href="#faq" onClick={()=>setMenuOpen(false)}>FAQs</a>
        <button className="nav-cta" onClick={scrollToWaitlist}>Join the waitlist <ArrowUpRight size={15}/></button>
      </nav>
      <button className="menu-toggle" aria-label={menuOpen?'Close menu':'Open menu'} onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?<X/>:<Menu/>}</button>
    </header>
    <main id="top">
      <section className="hero section-wrap">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line"/> DELIVERY, WITHOUT THE GUESSWORK</div>
          <h1>Your deliveries,<br/><em>tracked and trusted.</em></h1>
          <p className="hero-lede">Move more. Worry less. Twale gives Nigerian businesses a smarter way to send packages, protect customer details and know when every delivery arrives.</p>
          <div className="hero-actions"><button className="button button-primary" onClick={scrollToWaitlist}>Join the waitlist <ArrowRight size={18}/></button><a className="text-link" href="#how">See how it works <span><ArrowDownRightIcon/></span></a></div>
          <div className="hero-proof"><div className="proof-avatars"><span>L</span><span>I</span><span>O</span></div><div><strong>Built for Nigerian businesses</strong><small>Starting with Lagos, Ibadan & Ogun</small></div></div>
          <div className="hero-cities"><span><MapPin size={14}/> Lagos</span><span><MapPin size={14}/> Ibadan</span><span><MapPin size={14}/> Ogun State</span></div>
        </div>
        <div className="hero-visual">
          <div className="visual-orbit orbit-a"/><div className="visual-orbit orbit-b"/>
          <div className="route-label label-origin"><span className="route-dot"/> PICKUP <strong>Oshodi, Lagos</strong></div>
          <div className="route-label label-destination"><span className="route-dot destination-dot"/> DELIVERY <strong>Wuse 2, Abuja</strong></div>
          <svg className="route-svg" viewBox="0 0 580 500" fill="none" aria-hidden="true"><path d="M85 335 C135 245 170 395 245 290 S365 150 470 200" stroke="#FAC775" strokeWidth="3" strokeDasharray="8 9" strokeLinecap="round"/><path d="M85 335 C135 245 170 395 245 290 S365 150 470 200" stroke="#FAC775" strokeWidth="14" opacity=".12" strokeLinecap="round"/></svg>
          <div className="package-visual"><div className="package-top"/><div className="package-front"><span className="package-brand">twale</span><span className="package-stamp"><QrCode size={34}/><small>SCAN TO TRACK</small></span></div><div className="package-side"/></div>
          <div className="tracking-card"><div className="tracking-card-head"><div><span className="mini-label">LIVE DELIVERY PREVIEW</span><strong>Package on the way</strong></div><span className="live-pill"><i/> ON THE WAY</span></div><div className="tracking-code"><span>TRACKING ID</span><strong>TW-ABCD-123456</strong><button aria-label="Copy tracking ID" onClick={()=>navigator.clipboard?.writeText('TW-ABCD-123456')}><Boxes size={15}/></button></div><div className="tracking-route"><div className="route-steps"><span className="step-done"><Check size={12}/></span><span className="step-line"/><span className="step-current"/></div><div className="route-stops"><div><strong>Picked up</strong><small>Oshodi Park A · Lagos</small></div><div><strong>On the way</strong><small>Heading to Wuse Zone · Abuja</small></div></div></div><div className="tracking-card-foot"><span><ShieldCheck size={15}/> Name, phone & address hidden from driver</span><span>Demo tracking</span></div></div>
          <div className="floating-proof"><span><CircleCheck size={17}/></span><div><strong>Delivery confirmed</strong><small>One-time code verified</small></div></div>
        </div>
      </section>
      <section className="trust-strip"><div><strong>₦0</strong><span>to join the waitlist</span></div><div><strong>QR</strong><span>tracking on every package</span></div><div><strong>OTP</strong><span>proof of delivery</span></div><div><strong>3</strong><span>launch locations</span></div></section>
      <section className="problem-section section-pad" id="features">
        <div className="section-heading"><span className="eyebrow"><span className="eyebrow-line"/> THE DELIVERY PROBLEM</span><h2>Running a business is hard enough.<br/><em>Chasing deliveries shouldn't be.</em></h2><p>Every package carries your money, your reputation and a promise to your customer. Twale helps you stay in control after it leaves your hands.</p></div>
        <div className="problem-grid">{problems.map((p,i)=><article className="problem-card" key={p.title}><div className="problem-icon"><p.icon size={22}/></div><span className="card-index">0{i+1}</span><h3>{p.title}</h3><p>{p.body}</p></article>)}</div>
      </section>
      <section className="feature-section section-pad">
        <div className="feature-image"><img src="https://twale.ng/images/smiling-person-looking-at-smartphone.jpg" alt="Business owner checking a delivery on a smartphone"/><div className="image-caption"><span className="caption-icon"><ShieldCheck size={19}/></span><div><strong>Your business stays in control.</strong><small>One clear record, from pickup to delivery.</small></div></div></div>
        <div className="feature-copy"><span className="eyebrow"><span className="eyebrow-line"/> WHAT TWALE DOES</span><h2>One delivery.<br/><em>A complete trail.</em></h2><p>From the moment a package leaves your business to the moment it reaches your customer, you have the information and proof you need.</p><div className="feature-points"><div><span><QrCode size={20}/></span><div><strong>Track every package</strong><p>A unique QR code and tracking trail for each delivery.</p></div></div><div><span><PackageCheck size={20}/></span><div><strong>Proof of delivery</strong><p>One-time recipient confirmation records each successful handover.</p></div></div><div><span><ShieldCheck size={20}/></span><div><strong>Protect what you send</strong><p>Optional cargo insurance and privacy-first delivery details.</p></div></div></div><button className="button button-dark" onClick={scrollToWaitlist}>Get early access <ArrowRight size={17}/></button></div>
      </section>
      <section className="how-section section-pad" id="how"><div className="section-heading centered"><span className="eyebrow"><span className="eyebrow-line"/> SIMPLE FROM THE START</span><h2>Four steps. <em>More peace of mind.</em></h2><p>A straightforward delivery process designed around the way Nigerian businesses actually work.</p></div><div className="steps-grid">{steps.map((s,i)=><article className="step-card" key={s.number}><div className="step-top"><span>{s.number}</span><div className="step-illustration">{i===0?<ClipboardCheck/>:i===1?<Package/>:i===2?<Navigation/>:<QrCode/>}</div></div><h3>{s.title}</h3><p>{s.body}</p>{i!==3&&<div className="step-connector"><ArrowRight size={17}/></div>}</article>)}</div></section>
      <section className="business-section section-pad" id="businesses"><div className="business-heading"><div><span className="eyebrow"><span className="eyebrow-line"/> MADE FOR THE PEOPLE WHO SHIP</span><h2>Built for businesses<br/><em>that move every day.</em></h2></div><p>If you're sending packages regularly and need more visibility, better records and a safer way to deliver, Twale is being built with your business in mind.</p></div><div className="business-grid">{segments.map(s=><article className={'business-card '+s.visual} key={s.code}><div className="business-card-art"><span>{s.code}</span><div className="art-shape"><Package size={38}/></div></div><div className="business-card-copy"><h3>{s.title}</h3><p>{s.body}</p><ArrowUpRight size={18}/></div></article>)}</div><div className="volume-note"><div className="volume-icon"><Zap size={22}/></div><div><strong>Sending 3+ packages a day?</strong><p>Twale is designed for businesses with regular delivery volume.</p></div><button className="text-link" onClick={scrollToWaitlist}>Talk to us <ArrowRight size={16}/></button></div></section>
      <section className="launch-section section-pad"><div className="launch-copy"><span className="eyebrow"><span className="eyebrow-line"/> STARTING CLOSE TO HOME</span><h2>First stops.<br/><em>More places to come.</em></h2><p>Twale is beginning with business onboarding across three locations. Join from anywhere in Nigeria and tell us where you operate.</p><div className="launch-cities"><div><span className="city-pin"><MapPin size={17}/></span><div><strong>Lagos</strong><small>Launching first</small></div><span className="city-status">ONBOARDING</span></div><div><span className="city-pin"><MapPin size={17}/></span><div><strong>Ibadan</strong><small>Launching first</small></div><span className="city-status">ONBOARDING</span></div><div><span className="city-pin"><MapPin size={17}/></span><div><strong>Ogun State</strong><small>Launching first</small></div><span className="city-status">ONBOARDING</span></div></div></div><div className="launch-visual"><div className="launch-circle circle-one"/><div className="launch-circle circle-two"/><div className="launch-center"><Truck size={42}/><strong>Moving<br/>business forward.</strong></div><span className="launch-tag tag-lagos">LAGOS</span><span className="launch-tag tag-ibadan">IBADAN</span><span className="launch-tag tag-ogun">OGUN</span></div></section>
      <section className="waitlist-section section-pad" id="waitlist"><div className="waitlist-intro"><span className="eyebrow"><span className="eyebrow-line"/> LIMITED EARLY ACCESS</span><h2>Get your business<br/><em>ready to move.</em></h2><p>Be among the first businesses to experience a more reliable way to deliver. Early partners get launch pricing, priority onboarding and dedicated account support.</p><div className="waitlist-benefits"><div><CheckCircle2/> Discounted launch pricing</div><div><CheckCircle2/> Priority onboarding</div><div><CheckCircle2/> Dedicated account support</div></div><div className="waitlist-note"><ShieldCheck size={18}/><span>Your details are used to contact you about Twale early access. They are not shared with delivery riders.</span></div></div><div className="waitlist-form-wrap">{submitted?<div className="success-panel"><div className="success-icon"><CheckCircle2 size={34}/></div><span className="eyebrow">REQUEST PREVIEW COMPLETE</span><h3>You're on the list.</h3><p>Thanks, {form.owner}. This is an independent website concept, so your details have not been sent to Twale. The form interaction is a local preview only.</p><button className="button button-dark" onClick={()=>{setSubmitted(false);setForm({business:'',owner:'',phone:''})}}>Back to form <ArrowRight size={17}/></button></div>:<form className="waitlist-form" onSubmit={submit} noValidate><div className="form-heading"><span>EARLY ACCESS REQUEST</span><strong>Tell us about your business.</strong><small>It takes less than a minute.</small></div><label>Business name <b>*</b><input value={form.business} onChange={e=>setForm({...form,business:e.target.value})} placeholder="e.g. The Style House"/></label><label>Owner's name <b>*</b><input value={form.owner} onChange={e=>setForm({...form,owner:e.target.value})} placeholder="Your full name"/></label><label>Phone number <b>*</b><input type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+234 800 000 0000"/></label><div className="form-two"><label>Business location <b>*</b><select value={city} onChange={e=>setCity(e.target.value)}>{cities.map(c=><option key={c}>{c}</option>)}</select></label><label>Business type <small>(optional)</small><select value={businessType} onChange={e=>setBusinessType(e.target.value)}><option value="">Select category</option>{businessTypes.map(c=><option key={c}>{c}</option>)}</select></label></div>{city==='Other'&&<label>Your city <b>*</b><input value={otherCity} onChange={e=>setOtherCity(e.target.value)} placeholder="Enter your city"/></label>}<label>Packages per week <small>(optional)</small><select value={volume} onChange={e=>setVolume(e.target.value)}><option value="">Select volume</option>{volumes.map(v=><option key={v}>{v}</option>)}</select></label>{errors.length>0&&<div className="form-errors">{errors.map(e=><span key={e}>{e} is required or invalid.</span>)}</div>}<button className="button button-primary form-submit" type="submit">Request early access <ArrowRight size={18}/></button><small className="form-footnote"><LockKeyhole size={13}/> Free to join. No commitment. This demo does not submit personal data.</small></form>}</div></section>
      <section className="faq-section section-pad" id="faq"><div className="faq-heading"><span className="eyebrow"><span className="eyebrow-line"/> GOOD TO KNOW</span><h2>Questions, <em>answered.</em></h2><p>A few things businesses usually want to know before joining.</p></div><div className="faq-list">{faqs.map((f,i)=><div className={'faq-item '+(faqOpen===i?'active':'')} key={f[0]}><button onClick={()=>setFaqOpen(faqOpen===i?null:i)}><span>{f[0]}</span><ChevronDown size={19}/></button>{faqOpen===i&&<p>{f[1]}</p>}</div>)}</div></section>
    </main>
    <footer className="site-footer"><div className="footer-main"><div className="footer-brand"><a className="brand" href="#top"><img src="https://twale.ng/logo-white.png" alt="Twale"/></a><p>Move more. Worry less.<br/>Your deliveries, tracked and trusted.</p></div><div className="footer-links"><div><strong>Explore</strong><a href="#how">How it works</a><a href="#features">Why Twale</a><a href="#businesses">Who it's for</a></div><div><strong>Get started</strong><a href="#waitlist">Join the waitlist</a><a href="#faq">FAQs</a></div><div><strong>Launch locations</strong><span>Lagos</span><span>Ibadan</span><span>Ogun State</span></div></div></div><div className="footer-bottom"><span>© 2026 Twale. All rights reserved.</span><span>Independent concept preview · Not connected to Twale's live systems.</span><a href="#top">Back to top ↑</a></div></footer>
  </div>
}
function ArrowDownRightIcon(){return <ArrowUpRight size={16}/>}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>)
