import { useEffect, useLayoutEffect, useRef, useState, useMemo, forwardRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  original,
  yarns,
  motifs,
  gifts,
  giftError,
  hasURL,
  requiresURL,
  empty,
  ribbons,
  normalizeUrl,
  limits,
  cleanGift,
  encodeGift,
  decodeGift,
  giftPage,
} from './gifts.js'

const template = SCENE_HTML
history.scrollRestoration = 'manual'
// Private and offline editors also send recipients to the public production app.
const base = 'https://snowpost-winter-gifts.vercel.app/'
const key = 'snowpost:draft-1'
function readDraft() {
  try {
    const old = JSON.parse(sessionStorage.getItem(key))
    if (
      old &&
      Object.keys(limits).every((k) => typeof old[k] === 'string' && old[k].length <= limits[k]) &&
      Number.isInteger(old.ribbon) &&
      (!old.format || ['claw', 'kitchen', 'reels'].includes(old.format)) &&
      ribbons[old.ribbon]
    ) {
      cleanGift({ ...old, url: '' })
      return old
    }
  } catch {}
  return original
}
function route() {
  if (location.hash === '#reels') return { mode: 'receive', data: { ...original, format: 'reels' } }
  if (location.hash === '#claw') return { mode: 'receive', data: { ...original, format: 'claw' } }
  if (location.hash === '#example') return { mode: 'receive', data: original }
  if (!location.hash || location.hash === '#create')
    return { mode: 'edit', data: location.hash === '#create' ? empty : readDraft() }
  try {
    if (location.hash.startsWith('#gift='))
      return { mode: 'receive', data: decodeGift(location.hash.slice(6)) }
  } catch {}
  return { mode: 'invalid', data: empty }
}
function Icon({ name }) {
  const paths = {
    gift: 'M4 10v11h16V10M2 6.8h20V11H2zM12 7v14M12 7C4 7 4 2 7.3 2 10.1 2 12 7 12 7s1.9-5 4.7-5C20 2 20 7 12 7Z',
    link: 'M10 13.8a4.7 4.7 0 0 0 6.8 0l3.1-3.1A4.7 4.7 0 0 0 13.2 4l-1.6 1.6m2.4 4.6a4.7 4.7 0 0 0-6.8 0l-3.1 3.1a4.7 4.7 0 0 0 6.7 6.7l1.6-1.6',
    check: 'm5 12 4.5 4.5L19 7',
    download: 'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
    share:
      'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM9 10.5l6.5-4M9 13.5l6.5 4',
    edit: 'M14 5l5 5M4 20l5-1L21 7 17 3 5 15z',
    x: 'M5 5l14 14m0-14L5 19',
    copy: 'M9 8h11v13H9zM15 5V3H4v13h2',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
function Logo() {
  return (
    <div className="brand">
      <svg aria-hidden="true" viewBox="0 0 52 46">
        <g
          transform="rotate(-11 26 23)"
          strokeLinejoin="round"
          strokeWidth="2.1"
          stroke="#fff4dd"
          fill="none"
        >
          <rect x="5" y="12" width="41" height="28" rx="3" />
          <path d="m6 14 19 14 20-14M6 38l14-13m25 13L31 25" />
          <path fill="#f36457" d="M25 33C7 22 22 16 25 23c4-7 18-1 0 10Z" />
          <path d="m15 7-2-4m12 4 1-5m9 6 4-4" strokeLinecap="round" />
        </g>
      </svg>
      Snowpost
    </div>
  )
}
const wrappings = [
  {
    format: 'kitchen',
    label: 'Winter kitchen',
    short: 'Kitchen',
    title: 'Interactive winter gift',
    filename: 'Winter-Gift',
    share: 'A little winter gift',
    preview: 'Preview gift',
    icon: 'M2 11L12 3l10 8M5 9v12h14V9M10 21v-8h4v8M16 6V3h3v6',
  },
  {
    format: 'claw',
    label: 'Claw machine',
    short: 'Claw',
    title: 'Interactive claw machine',
    filename: 'Claw-Gift',
    share: 'Catch your gift!',
    preview: 'Play a round',
    icon: 'M4 3h16M12 3v5M9 8h6v4H9zM9 12l-6 5 3 5 3-2M15 12l6 5-3 5-3-2M12 12v5',
  },
  {
    format: 'reels',
    label: 'Lucky reels',
    short: 'Reels',
    title: 'Interactive Lucky Reels machine',
    filename: 'Lucky-Reels-Gift',
    share: 'Spin for your gift!',
    preview: 'Try a spin',
    icon: 'M3 5h16v14H3zM3 15h16M8 5v10m6-10v10M19 13h3V7M5.5 9v2M11 9v2m5.5-2v2',
  },
]
const wrappingFor = (data) => wrappings.find((item) => item.format === (data.format || 'kitchen'))
function Header({ draft, setDraft, frame }) {
  const [sound, setSound] = useState(false)
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  useEffect(() => {
    const el = frame.current
    const update = () =>
      setSound(el.contentDocument?.getElementById('sound')?.getAttribute('aria-pressed') === 'true')
    const resize = () => setFull(Boolean(document.fullscreenElement))
    el.addEventListener('load', update)
    el.addEventListener('sound-change', update)
    document.addEventListener('fullscreenchange', resize)
    update()
    return () => {
      el.removeEventListener('load', update)
      el.removeEventListener('sound-change', update)
      document.removeEventListener('fullscreenchange', resize)
    }
  }, [draft.format])
  return (
    <header className="masthead">
      <Logo />
      <nav className="formats" aria-label="Gift wrapping">
        {wrappings.map(({ format, label, icon, short }) => (
          <button
            type="button"
            key={format}
            aria-label={label}
            aria-pressed={(draft.format || 'kitchen') === format}
            onClick={() => {
              if ((draft.format || 'kitchen') !== format) {
                setDraft({ ...draft, format })
                window.scrollTo(0, 0)
              }
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            <span className="full-label">{label}</span>
            <span className="short-label">{short}</span>
          </button>
        ))}
      </nav>
      <div className="utilities">
        <button
          aria-pressed={sound}
          aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
          title={sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => frame.current.contentDocument.getElementById('sound')?.click()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9h4l5-4v14l-5-4H3z" />
            <path d={sound ? 'M16 8Q20 12 16 16M19 5Q26 12 19 19' : 'm16 10 5 5m0-5-5 5'} />
          </svg>
        </button>
        {document.fullscreenEnabled && (
          <button
            aria-label={full ? 'Exit full screen' : 'Full screen'}
            title={full ? 'Exit full screen' : 'Full screen'}
            onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={full ? 'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6' : 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'}
              />
            </svg>
          </button>
        )}
      </div>
    </header>
  )
}
// Isolating the 3D document also makes it possible to give a recipient the entire
// working scene in a file without bundling the creator or its draft state.
const Scene = forwardRef(function Scene({ data, mode, onPreview }, frame) {
  const [loaded, setLoaded] = useState(false)
  const latest = useRef(onPreview)
  latest.current = onPreview
  const page = useMemo(
    () => giftPage(template, mode === 'receive' ? data : { ...empty, format: data.format }),
    [],
  )
  const editing = mode === 'edit' || mode === 'share' || mode === 'design'
  useLayoutEffect(() => {
    const el = frame.current
    const win = el.contentWindow
    const sync = () => {
      const slot = document.getElementById('preview-space')?.getBoundingClientRect()
      const x = editing && slot ? (slot.left + slot.width / 2) / el.clientWidth : 0.5
      win.winterScene?.configure(data, editing ? 'edit' : mode, x)
      win.document.body?.classList.toggle('designing', mode === 'design')
      if (mode === 'letter') win.winterScene?.letter()
    }
    const ready = () => {
      sync()
      setLoaded(true)
    }
    const preview = () => latest.current(true)
    const resize = new ResizeObserver(sync)
    resize.observe(el)
    win.addEventListener('scene-ready', ready)
    win.addEventListener('preview-request', preview)
    el.addEventListener('load', ready)
    if (win.winterScene) ready()
    return () => {
      resize.disconnect()
      win.removeEventListener('scene-ready', ready)
      win.removeEventListener('preview-request', preview)
      el.removeEventListener('load', ready)
    }
  }, [mode, data, loaded])
  return (
    <iframe
      ref={frame}
      allow="fullscreen; autoplay"
      title={wrappingFor(data).title}
      className={'scene ' + (loaded ? 'loaded' : '')}
      srcDoc={page}
    />
  )
})
function Editor({ draft, setDraft, onWrap }) {
  const [error, setError] = useState('')
  const urlField = useRef(null)
  const kind = draft.kind || 'link'
  const colorLabel = 'Gift box color'
  const change = (field) => (e) => {
    const value = ['code', 'voucher'].includes(field)
      ? e.target.value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gu, '')
      : e.target.value
    setError('')
    setDraft((old) => ({ ...old, [field]: value }))
  }
  const invalidLink =
    hasURL(kind) && (normalizeUrl(draft.url) === null || (requiresURL(kind) && !draft.url.trim()))
  const verify = () => {
    const message = giftError(draft)
    if (!message) return true
    setError(message)
    const field = invalidLink ? urlField.current : document.querySelector('[name="' + kind + '"]')
    field?.focus()
    return false
  }
  return (
    <form
      className="paper"
      onSubmit={(e) => {
        e.preventDefault()
        if (verify()) onWrap()
      }}
    >
      <h1>Make a gift</h1>
      <div className="pair">
        <label>
          To
          <input
            name="recipient"
            value={draft.to}
            placeholder="Their name"
            maxLength={limits.to}
            onChange={change('to')}
            autoComplete="off"
          />
        </label>
        <label>
          From
          <input
            name="sender"
            value={draft.from}
            placeholder="Your name"
            maxLength={limits.from}
            onChange={change('from')}
            autoComplete="off"
          />
        </label>
      </div>
      <label className="note">
        <span>
          Your message{' '}
          <small>
            {draft.message.length} / {limits.message}
          </small>
        </span>
        <textarea
          name="message"
          rows="3"
          maxLength={limits.message}
          value={draft.message}
          onChange={change('message')}
          placeholder="Write something just for them…"
        />
      </label>
      <div className="gift-type">
        <label htmlFor="gift-type">Digital gift</label>
        <select
          id="gift-type"
          value={kind}
          onChange={(e) => {
            const next = e.target.value
            setError('')
            setDraft({
              ...draft,
              kind: next,
              url: next === 'link' && kind === 'code' ? draft.url : '',
              code: '',
              voucher: '',
            })
          }}
        >
          {Object.entries(gifts).map(([v, [text]]) => (
            <option key={v} value={v}>
              {text}
            </option>
          ))}
        </select>
      </div>
      {kind === 'code' && (
        <label className="extra">
          Redeem code
          <input
            name="code"
            aria-invalid={Boolean(error) && !invalidLink}
            aria-describedby={error && !invalidLink ? 'gift-error' : undefined}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck="false"
            value={draft.code || ''}
            maxLength={80}
            onChange={change('code')}
            placeholder="Enter an existing gift card code"
          />
          <small>Anyone with the gift link can use this code. Share it privately.</small>
        </label>
      )}
      {kind === 'voucher' && (
        <label className="extra">
          Good for
          <input
            name="voucher"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'gift-error' : undefined}
            maxLength={90}
            value={draft.voucher || ''}
            placeholder="A homemade dinner for two"
            onChange={change('voucher')}
          />
        </label>
      )}
      {hasURL(kind) && (
        <label className="url">
          {kind === 'code' ? 'Redemption link' : kind === 'link' ? 'Gift link' : gifts[kind][0] + ' link'}{' '}
          {!requiresURL(kind) && <small>(optional)</small>}
          <span className="url-input">
            <Icon name="link" />
            <input
              ref={urlField}
              type="text"
              inputMode="url"
              name="url"
              aria-label={
                kind === 'code' ? 'Redemption link' : kind === 'link' ? 'Gift link' : gifts[kind][0] + ' link'
              }
              spellCheck="false"
              autoComplete="off"
              maxLength={limits.url}
              placeholder="https://…"
              value={draft.url}
              onChange={change('url')}
              aria-invalid={Boolean(error) && invalidLink}
              aria-describedby={error && invalidLink ? 'gift-error' : undefined}
            />
            {draft.url && (
              <button
                type="button"
                className="erase"
                onClick={() => {
                  setDraft({ ...draft, url: '' })
                  setError('')
                  urlField.current.focus()
                }}
                aria-label="Remove gift link"
              >
                <Icon name="x" />
              </button>
            )}
          </span>
          {requiresURL(kind) && <small>Use a link your recipient can access.</small>}
        </label>
      )}
      {error && (
        <p role="alert" id="gift-error">
          {error}
        </p>
      )}
      <div className="colors" role="group" aria-label={colorLabel}>
        <strong>{colorLabel}</strong>
        <div>
          {ribbons.map((item, i) => (
            <button
              type="button"
              key={item.name}
              title={item.name}
              aria-label={item.name}
              aria-pressed={i === draft.ribbon}
              onClick={() => setDraft({ ...draft, ribbon: i })}
              style={{ '--swatch': item.color }}
            >
              {i === draft.ribbon && <Icon name="check" />}
            </button>
          ))}
        </div>
      </div>
      <button className="primary" type="submit">
        <Icon name="edit" />
        Design card
      </button>
    </form>
  )
}
function Design({ data, draft, setDraft, frame, onBack, onWrap, onLetter, onPreview }) {
  const canvas = useRef(null),
    patches = useRef([])
  const [ready, setReady] = useState(false)
  const tone = data.yarn || 0,
    illustration = data.motif || 0
  useEffect(() => {
    let stopped = false
    const el = frame.current
    async function draw() {
      const art = el.contentWindow.cardArt
      if (!art) return
      await art.ready
      if (stopped) return
      const ctx = canvas.current.getContext('2d')
      ctx.clearRect(0, 0, 1200, 1500)
      ctx.drawImage(art.paintCard(data), 0, 0)
      patches.current.forEach((c, i) => {
        const ctx = c.getContext('2d')
        ctx.clearRect(0, 0, 150, 150)
        ctx.drawImage(art.patch(i), 0, 0, 150, 150)
      })
      setReady(true)
    }
    draw()
    el.addEventListener('load', draw)
    return () => {
      stopped = true
      el.removeEventListener('load', draw)
    }
  }, [data])
  return (
    <>
      <div id="preview-space" className="design-stage">
        <button
          type="button"
          className="swatch-preview"
          onClick={onLetter}
          disabled={!ready}
          aria-label="Preview card animation"
        >
          <canvas ref={canvas} width="1200" height="1500" aria-label="Live knitted card preview" />
        </button>
      </div>
      <section className="paper design-controls">
        <h1>Design card</h1>
        <div className="colors" role="group" aria-label="Knit color">
          <strong>
            Knit color <small>{yarns[tone].name}</small>
          </strong>
          <div>
            {yarns.map((item, i) => (
              <button
                type="button"
                aria-pressed={tone === i}
                key={item.name}
                title={item.name}
                aria-label={item.name}
                style={{ '--swatch': item.color }}
                onClick={() => setDraft({ ...draft, yarn: i })}
              >
                {tone === i && <Icon name="check" />}
              </button>
            ))}
          </div>
        </div>
        <div className="motif-label">Illustration</div>
        <div className="motifs" role="group" aria-label="Illustration">
          {motifs.map((item, i) => (
            <button
              key={item}
              aria-pressed={illustration === i}
              onClick={() => setDraft({ ...draft, motif: i })}
            >
              <canvas
                ref={(el) => {
                  patches.current[i] = el
                }}
                width="150"
                height="150"
                aria-hidden="true"
              />
              {item}
            </button>
          ))}
        </div>
        <button className="text-button motion-preview" disabled={!ready} onClick={onLetter}>
          <Icon name="eye" />
          Preview card
        </button>
        <button className="primary" onClick={onWrap}>
          <Icon name="gift" />
          Wrap &amp; share
        </button>
        <div className="design-links">
          <button className="text-button" onClick={onBack}>
            <Icon name="edit" />
            Edit gift
          </button>
          <button className="text-button" onClick={() => onPreview(true)}>
            Preview full gift
          </button>
        </div>
      </section>
    </>
  )
}
function Share({ data, onEdit, onNew, onPreview, onDesign }) {
  const [notice, setNotice] = useState('')
  const linkField = useRef(null)
  const giftUrl = base + '#gift=' + encodeGift(data)
  const canShare = Boolean(navigator.share)
  const fileName =
    wrappingFor(data).filename + (data.to ? '-' + data.to.replace(/[^\p{L}\p{N}]+/gu, '-') : '') + '.html'
  function makeFile() {
    return new File([giftPage(template, data)], fileName, { type: 'text/html' })
  }
  async function copy() {
    try {
      if (!navigator.clipboard) throw Error()
      await navigator.clipboard.writeText(giftUrl)
      setNotice('Gift link copied.')
    } catch {
      linkField.current.focus()
      linkField.current.select()
      setNotice('Link selected. Copy it with your browser’s Copy command.')
    }
  }
  function download() {
    const blob = URL.createObjectURL(makeFile())
    const a = document.createElement('a')
    a.href = blob
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(blob), 30000)
    setNotice('Send the HTML file and ask them to open it in a browser.')
  }
  async function share() {
    try {
      await navigator.share({
        url: giftUrl,
        title: wrappingFor(data).share,
      })
      setNotice('Gift link shared.')
    } catch (e) {
      if (e.name !== 'AbortError') setNotice('Use Copy link to share your gift instead.')
    }
  }
  return (
    <section className="paper result">
      <h1>All wrapped!</h1>
      <p className="lead">{data.to ? 'Your gift for ' + data.to + ' is ready.' : 'Your gift is ready.'}</p>
      <h2>Share your gift link</h2>
      <p>
        {' '}
        {data.kind === 'code'
          ? 'Anyone with this link can read and use the redeem code. Send it privately.'
          : 'Anyone with the link can open your gift and read your note without signing in.'}
      </p>
      <div className="copy">
        <input
          ref={linkField}
          readOnly
          aria-label="Gift link to share"
          value={giftUrl}
          onFocus={(e) => e.target.select()}
        />
        <button onClick={copy}>
          <Icon name="copy" />
          Copy link
        </button>
      </div>
      {canShare && (
        <button className="primary" onClick={share}>
          <Icon name="share" />
          Share link
        </button>
      )}
      <p className="notice" role="status">
        {notice}
      </p>
      <button className="text-button offline" onClick={download}>
        <Icon name="download" />
        Download offline gift
      </button>
      <div className="result-actions">
        <button onClick={onEdit} className="text-button">
          <Icon name="edit" />
          Edit gift
        </button>
        <button onClick={onDesign} className="text-button">
          Design
        </button>
        <button onClick={() => onPreview(true)} className="text-button">
          <Icon name="eye" />
          Preview
        </button>
        <button onClick={onNew} className="text-button">
          New gift
        </button>
      </div>
    </section>
  )
}
function App() {
  const [initial] = useState(route)
  const [mode, setMode] = useState(initial.mode)
  const [draft, setDraft] = useState(initial.data)
  const [previous, setPrevious] = useState('edit')
  const frame = useRef(null)
  const intro = useRef(false)
  const editing = mode === 'edit' || mode === 'share' || mode === 'design'
  const data = useMemo(() => cleanGift({ ...draft, url: normalizeUrl(draft.url) || '' }), [draft])
  useEffect(() => {
    function changed() {
      location.reload()
    }
    addEventListener('hashchange', changed)
    return () => removeEventListener('hashchange', changed)
  }, [])
  useEffect(() => {
    if (mode === 'edit' || mode === 'design')
      try {
        const { code, ...saved } = draft
        if (saved.kind === 'code') saved.url = ''
        sessionStorage.setItem(key, JSON.stringify(saved))
      } catch {}
  }, [draft, mode])
  useLayoutEffect(() => {
    if (mode === 'preview' && intro.current) {
      intro.current = false
      frame.current?.contentWindow.winterScene?.unwrap()
      frame.current?.focus()
    }
    if (mode === 'share') document.querySelector('.result')?.scrollIntoView({ block: 'nearest' })
    if (mode !== 'share') window.scrollTo(0, 0)
    if (mode === 'letter') {
      const win = frame.current.contentWindow
      const back = () => setMode('design')
      win.addEventListener('letter-closed', back)
      return () => win.removeEventListener('letter-closed', back)
    }
  }, [mode])
  const preview = (unwrap = false) => {
    if (giftError(draft)) {
      document.querySelector('form')?.requestSubmit()
      return
    }
    setPrevious(mode)
    intro.current = unwrap
    setMode('preview')
  }
  function startOver() {
    setDraft(empty)
    setMode('edit')
    window.scrollTo(0, 0)
  }
  if (mode === 'invalid')
    return (
      <main className="invalid">
        <section className="paper">
          <h1>Missing gift</h1>
          <p>This link looks incomplete. Ask the sender to copy the whole gift link again.</p>
          <a className="primary" href="#create">
            Make a gift
          </a>
        </section>
      </main>
    )
  return (
    <main
      className={
        (editing ? 'studio' : 'viewer') +
        (data.format === 'reels' ? ' reels' : data.format === 'claw' ? ' arcade' : '') +
        (mode === 'design' ? ' designing' : '')
      }
    >
      <Scene key={data.format || 'kitchen'} ref={frame} data={data} mode={mode} onPreview={preview} />
      {editing && (
        <>
          <Header {...{ draft, setDraft, frame }} />
          <div className="layout">
            {mode === 'design' ? (
              <Design
                key={data.format || 'kitchen'}
                {...{
                  data,
                  draft,
                  setDraft,
                  frame,
                  onPreview: preview,
                  onBack: () => setMode('edit'),
                  onWrap: () => setMode('share'),
                  onLetter: () => setMode('letter'),
                }}
              />
            ) : (
              <>
                <div id="preview-space">
                  <button className="preview" onClick={() => preview(true)}>
                    {wrappingFor(data).preview}
                    <svg viewBox="0 0 62 56" aria-hidden="true">
                      <path d="M3 48Q26 57 42 39Q54 22 37 23C22 23 30 55 49 34Q61 20 48 4M43 20L47 3L60 13" />
                    </svg>
                  </button>
                </div>
                {mode === 'share' ? (
                  <Share
                    onDesign={() => setMode('design')}
                    data={data}
                    onEdit={() => setMode('edit')}
                    onPreview={preview}
                    onNew={startOver}
                  />
                ) : (
                  <Editor {...{ draft, setDraft, onWrap: () => setMode('design') }} />
                )}
              </>
            )}
          </div>
        </>
      )}
      {(mode === 'preview' || mode === 'letter') && (
        <button className="exit" onClick={() => setMode(mode === 'letter' ? 'design' : previous)}>
          <Icon name="x" />
          Exit preview
        </button>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')).render(<App />)
