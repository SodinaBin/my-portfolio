import { useState } from 'react'
import { CHANNELS, EMAILJS } from '../data/contact'
import Observatory from './Observatory'

const ICONS = {
  email: (
    <path d="M3 6.5h18v11H3zM3.5 7l8.5 6.5L20.5 7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  ),
  github: (
    <path
      fill="currentColor"
      d="M12 2.5a9.5 9.5 0 0 0-3 18.52c.48.09.65-.2.65-.46v-1.6c-2.65.57-3.2-1.28-3.2-1.28-.44-1.1-1.06-1.4-1.06-1.4-.87-.6.06-.58.06-.58.96.07 1.46.98 1.46.98.85 1.46 2.23 1.04 2.78.8.08-.62.33-1.04.6-1.28-2.11-.24-4.33-1.06-4.33-4.7 0-1.04.37-1.9.98-2.56-.1-.24-.43-1.21.09-2.52 0 0 .8-.26 2.61.97a9 9 0 0 1 4.76 0c1.81-1.23 2.6-.97 2.6-.97.53 1.31.2 2.28.1 2.52.61.67.98 1.52.98 2.56 0 3.65-2.23 4.46-4.35 4.7.34.29.65.87.65 1.76v2.6c0 .26.17.56.66.46A9.5 9.5 0 0 0 12 2.5Z"
    />
  ),
  linkedin: (
    <path
      fill="currentColor"
      d="M4.5 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM3 9h3v11.5H3zM9 9h2.9v1.6h.04c.4-.76 1.38-1.56 2.85-1.56 3.05 0 3.61 2 3.61 4.6v6.36h-3v-5.64c0-1.35-.03-3.08-1.88-3.08-1.88 0-2.17 1.47-2.17 2.98v5.74H9z"
    />
  ),
}

const configured = Boolean(EMAILJS.serviceId && EMAILJS.templateId && EMAILJS.publicKey)

async function transmit({ name, email, message }) {
  if (!configured) {
    // no email service set up yet: hand the message to the visitor's mail app
    const to = CHANNELS.find((c) => c.id === 'email')?.value ?? ''
    const subject = encodeURIComponent(`Portfolio message from ${name}`)
    const body = encodeURIComponent(`${message}\n\n${name}\n${email}`)
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`
    return
  }
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS.serviceId,
      template_id: EMAILJS.templateId,
      user_id: EMAILJS.publicKey,
      // both naming styles: ours, and the default EmailJS "Contact Us" template's
      template_params: {
        from_name: name,
        reply_to: email,
        name,
        email,
        message,
        title: 'Portfolio message',
        time: new Date().toLocaleString(),
      },
    }),
  })
  if (!res.ok) throw new Error(`EmailJS ${res.status}`)
}

function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' })
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [sentAt, setSentAt] = useState('')
  const [sky, setSky] = useState(null) // what the observatory is seeing: 'ufo' | 'decoded' | null

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  async function onSubmit(e) {
    e.preventDefault()
    if (status === 'sending') return
    // the hidden "website" field is a trap for bots
    if (form.website) {
      setStatus('sent')
      return
    }
    setStatus('sending')
    try {
      await transmit(form)
      setSentAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
      setStatus('sent')
      setForm({ name: '', email: '', message: '', website: '' })
    } catch {
      setStatus('error')
    }
  }

  const links = CHANNELS.filter((c) => c.href)
  const email = CHANNELS.find((c) => c.id === 'email')

  return (
    <section id="contact" className="relative mx-auto max-w-6xl px-6 pt-32 pb-40" aria-labelledby="contact-heading">
      <header data-reveal>
        <p className="mono-label text-[0.72rem]">Deep space network</p>
        <h2 id="contact-heading" className="mt-3 text-3xl font-bold text-white md:text-4xl">
          Open a channel
        </h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-white/70">
          Have an opportunity, a project or just a question? Send a transmission and it lands straight in
          my inbox. I'll get back to you.
        </p>
      </header>

      {/* the ground station: a telescope site, listening */}
      <div className="observatory-frame mt-12" data-reveal style={{ '--reveal-i': 1 }}>
        <Observatory status={status} onSky={setSky} />
        <p className="obs-tag obs-tag-left mono-label">Ground station · Cambodia</p>
        <span className={`mission-status obs-tag obs-tag-right ${sky === 'ufo' ? 'status-anomaly' : 'status-orbit'}`}>
          <span className={`status-light ${sky === 'ufo' ? 'status-anomaly' : 'status-orbit'}`} />
          {status === 'sending'
            ? 'Transmitting'
            : sky === 'ufo'
              ? 'Anomaly detected'
              : sky === 'decoded'
                ? 'Signal decoded'
                : 'Listening'}
        </span>
        <p className="obs-tag obs-tag-bottom mono-label">Array · 8 dishes · X band 8.4 GHz</p>
      </div>

      <div
        className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-8"
        data-reveal
        style={{ '--reveal-i': 2 }}
      >
        {/* direct frequencies */}
        <aside className="mission-panel flex flex-col lg:self-start">
          <p className="mono-label">Direct frequencies</p>
          <ul className="mt-3 space-y-2">
            {links.map((c) => (
              <li key={c.id}>
                <a
                  className="comms-link"
                  href={c.href}
                  {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
                >
                  <svg viewBox="0 0 24 24" className="comms-link-icon" aria-hidden="true">
                    {ICONS[c.id]}
                  </svg>
                  <span className="min-w-0">
                    <span className="comms-link-label">{c.label}</span>
                    <span className="comms-link-value">{c.value}</span>
                  </span>
                  <span className="comms-link-arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mono-label mt-6 !text-[0.62rem]">Cambodia · UTC+7</p>
        </aside>

        {/* the transmission */}
        <div className="mission-panel">
          {status === 'sent' ? (
            <div className="mission-detail comms-sent" role="status">
              <span className="comms-sent-mark" aria-hidden="true" />
              <p className="mono-label mt-6">Transmission logged{sentAt && ` · ${sentAt}`}</p>
              <h3 className="mt-2 text-2xl font-bold text-white">Signal received</h3>
              <p className="mt-3 max-w-sm leading-relaxed text-white/70">
                {configured
                  ? 'Thanks for reaching out. Your message is on its way to my inbox, and I will reply to the address you gave.'
                  : 'Your mail app should have opened with the message ready. Just press send there.'}
              </p>
              <button type="button" className="tech-chip mt-7" onClick={() => setStatus('idle')}>
                Send another transmission
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="comms-form">
              <div className="flex items-center justify-between gap-3">
                <p className="mono-label">New transmission</p>
                <p className="mono-label !text-[0.6rem] opacity-70">CH-07 · 8.4 GHz</p>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <label className="comms-field">
                  <span className="mono-label">Callsign · your name</span>
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={form.name}
                    onChange={update('name')}
                    placeholder="Jane Doe"
                  />
                </label>
                <label className="comms-field">
                  <span className="mono-label">Return frequency · your email</span>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    maxLength={200}
                    value={form.email}
                    onChange={update('email')}
                    placeholder="jane@example.com"
                  />
                </label>
              </div>

              <label className="comms-field mt-5">
                <span className="mono-label">Message</span>
                <textarea
                  name="message"
                  required
                  rows={6}
                  maxLength={5000}
                  value={form.message}
                  onChange={update('message')}
                  placeholder="Hello from Earth…"
                />
              </label>

              {/* bots fill this in; people never see it */}
              <label className="comms-trap" aria-hidden="true">
                Website
                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={update('website')} />
              </label>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-white/55" aria-live="polite">
                  {status === 'error' ? (
                    <span className="text-amber-300/90">
                      Signal lost. Please try again, or write to{' '}
                      <a className="underline underline-offset-4" href={email?.href}>
                        {email?.value}
                      </a>
                      .
                    </span>
                  ) : status === 'sending' ? (
                    'Transmitting…'
                  ) : (
                    'All fields required.'
                  )}
                </p>
                <button type="submit" className="comms-send" disabled={status === 'sending'}>
                  <span>{status === 'sending' ? 'Transmitting' : 'Transmit'}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 12h13M12 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

export default Contact
