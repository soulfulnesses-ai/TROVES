/*
 * voyage.js: السفينة وخريطة العام والجزيرة. ملف واحد مستقل، بلا مكتبات.
 *
 * ثلاثة عناصر توضع في أي صفحة:
 *   <voyage-ship></voyage-ship>        السفينة ونوافذها
 *   <voyage-chart></voyage-chart>      خريطة العام والجزيرة في الضباب
 *   <voyage-arrival></voyage-arrival>  الوصول إلى الجزيرة في 31 ديسمبر
 *
 * الملف يرسم فقط: لا يقرأ أي تخزين ولا يكتب فيه، ولا يتصل بالإنترنت، وتنسيقه معزول
 * داخل كل عنصر فلا يغيّر شكل الصفحة. تعطيه الصفحة البيانات، ويخبرها هو بما حدث.
 *
 * السفينة:
 *   ship.data = { cabins: [{ id, name, color: '#ff9d92', icon: '♥', done: 0.6 }] }
 *     done من 0 إلى 1: مقدار نور النافذة. icon رمز تعبيري أو حرف، وهو اختياري.
 *   ship.addEventListener('cabin', (e) => e.detail)      // { id } أو { id: null } عند الإغلاق
 *
 * الخريطة والوصول يأخذان البيانات نفسها:
 *   const year = {
 *     year: 2026,
 *     today: '2026-09-22',                               // اختياري، والافتراضي تاريخ الجهاز
 *     days: { '2026-03-02': 3 },                         // كم شيئًا أُنجز في كل يوم
 *     milestones: ['2026-02-17'],                        // أيام اكتمال المحطات
 *     treasures: [{ date: '2026-11-14', title: 'إلى نفسي', opened: false }],
 *     name: '',                                          // اسم الجزيرة
 *   }
 *   chart.data = year
 *   arrival.data = year
 *   chart.addEventListener('month', (e) => e.detail.month)   // '2026-03'
 *   arrival.addEventListener('name', (e) => e.detail.name)   // احفظيه في بيانات صفحتك
 *
 *   <voyage-arrival> يبقى مخفيًا حتى 31 ديسمبر. لرؤيته قبل ذلك: أضيفي الصفة preview.
 *   اللغة والاتجاه من صفة lang على العنصر أو على <html>: ‏ar أو en.
 */
;(() => {
  'use strict'

  // ---------------------------------------------------------------- الألوان
  // يمكن تغيير أي لون من صفحتك، مثل: voyage-ship { --accent: #ffc0cb }
  const COLOURS = `
    :host {
      --navy-950: #071a30; --navy-900: #0c2645; --navy-800: #163a63; --line: #234b75;
      --foam: #ecf6f8; --quiet: #a8c3d5; --accent: #86d5dc; --brass: #efcf8e; --coral: #ffa195;
      --light: #ffe2a6; --shell: #a88a5c; --sea-far: #1b5a80; --sea-near: #245478;
      --sky-top: #030d1f; --sky-low: #2c4a72; --water: #092440;
      --sail-light: #fff; --sail-shade: #c3dbe6; --hull-top: #2d5c86; --hull-low: #16375a;
      --hill: #1d5650; --grass: #266f60; --sand: #16171c;
      --stone: #8193ab; --stone-shade: #5f728c; --wall: #74879f; --roof: #3c6f9c;
      --cypress: #1c5f55; --cypress-lit: #2f8a74; --trunk: #8a6a45;
      display: block; color: var(--foam); font: inherit;
    }
    :host([hidden]) { display: none }
    svg { display: block; inline-size: 100%; block-size: auto; margin-inline: auto }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important } }
  `

  // ---------------------------------------------------------------- النصوص
  const WORDS = {
    ar: {
      arrived: 'رسينا',
      about:
        'هذه الجزيرة من صنع هذا العام. في القلعة نافذة مضيئة لكل شهر فيه إنجاز، والسرو يكثر مع الأيام، والأعلام محطات اكتملت، والصناديق كنوز فُتحت.',
      name: 'اسم الجزيرة',
      hint: 'ما الاسم الذي يليق بهذا العام؟',
      unseen: 'جزيرة لم تتضح بعد',
      days: (n) => `أيام فيها إنجاز: ${n}`,
      milestones: (n) => `محطات: ${n}`,
      treasures: (n) => `كنوز فُتحت: ${n}`,
      place: (north, across) => `${north}° شمالًا، ${across}° غربًا`,
      next: (title, place) => `الكنز القادم: ${title}، عند ${place}`,
      chest: 'صندوق كنز',
      chart: 'خريطة العام',
    },
    en: {
      arrived: 'We have arrived',
      about:
        'This island is made of your year. A window in the castle is lit for each month with something done, the cypresses grow with your days, the flags are milestones reached, and the chests are treasures opened.',
      name: 'Name of the island',
      hint: 'What would you call this year?',
      unseen: 'An island, not yet clear',
      days: (n) => `Days with something done: ${n}`,
      milestones: (n) => `Milestones: ${n}`,
      treasures: (n) => `Treasures opened: ${n}`,
      place: (north, across) => `${north}° north, ${across}° east`,
      next: (title, place) => `Next treasure: ${title}, at ${place}`,
      chest: 'Treasure chest',
      chart: 'The map of the year',
    },
  }

  // ---------------------------------------------------------------- أدوات
  const STAR = 'm0-8 1.7 6.3L8 0 1.7 1.7 0 8l-1.7-6.3L-8 0l6.3-1.7z'
  const pad = (n) => String(n).padStart(2, '0')
  const clamp = (n, low, high) => Math.min(Math.max(n, low), high)
  /** كل نص يأتي من البيانات يمر من هنا، فلا يُقرأ أبدًا على أنه كود. */
  const safe = (text) =>
    String(text ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    )
  const safeColour = (colour) =>
    typeof colour === 'string' && /^[#\w\s.,%()-]+$/.test(colour) && !/url/i.test(colour)
      ? colour
      : '#86d5dc'
  const deviceDate = () => {
    const now = new Date()
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  }
  const north = (date) => Number(date.slice(5, 7))
  const across = (date) => Number(date.slice(8, 10))
  const monthsOf = (year) => Array.from({ length: 12 }, (_, i) => `${year}-${pad(i + 1)}`)
  const daysOf = (month) => {
    const [y, m] = month.split('-').map(Number)
    const last = new Date(y, m, 0).getDate()
    return Array.from({ length: last }, (_, i) => `${month}-${pad(i + 1)}`)
  }
  let count = 0

  // ---------------------------------------------------------------- رسم السفينة
  const SHIP_WIDTH = 342
  const HULL =
    'M-14 206C50 216 120 220 190 220H346C352 220 355 224 354 230L340 318C336 344 318 360 290 360H130C70 354 18 290-14 206z'
  const MASTS = [
    { x: 110, top: 36, foot: 186, w: 74 },
    { x: 206, top: 2, foot: 178, w: 84 },
    { x: 296, top: 48, foot: 182, w: 72 },
  ]
  const LIGHTS = [82, 144, 206, 268].flatMap((x) => [
    [x, 246],
    [x + 6, 296],
  ])

  function mast({ x, top, foot, w }, furled, cloth) {
    const head = top + 8
    const tall = foot - head
    const sail = furled
      ? `<path fill="var(--foam)" d="M${x - 3} ${foot - 14}h${-w * 0.8}q-7 7 0 13h${w * 0.8}z"/>`
      : `<path fill="url(#${cloth})" d="M${x - 5} ${head}C${x - w * 0.55} ${head + tall * 0.35} ${x - w} ${head + tall * 0.72} ${x - w} ${foot}Q${x - w * 0.5} ${foot + 7} ${x - 5} ${foot}z"/>
        ${[0.3, 0.52, 0.75].map((p) => `<path stroke="#8fb3c9" opacity=".7" d="M${x - 5} ${head + tall * p}L${x - w * (p * 0.95 + 0.08)} ${head + tall * (p + 0.03)}"/>`).join('')}
        <path fill="#9fc6d8" opacity=".85" d="M${x + 5} ${head + 18}C${x + w * 0.2} ${head + tall * 0.4} ${x + w * 0.36} ${head + tall * 0.75} ${x + w * 0.38} ${foot - 2}L${x + 5} ${foot}z"/>`
    return `${sail}<path fill="var(--foam)" d="M${x - 3.5} ${top}h7l1.5 218h-10z"/>
      <circle fill="var(--light)" style="filter:drop-shadow(0 0 5px var(--light))" cx="${x}" cy="${top - 2}" r="3.5"/>`
  }

  /** السفينة بعرض 368 وارتفاع 360. تبحر يسارًا كما تُقرأ العربية، أو يمينًا مع mirrored. */
  function shipDrawing({ mirrored = false, furled = false, lights = false } = {}) {
    const id = `v${++count}`
    return `<g ${mirrored ? `transform="matrix(-1 0 0 1 ${SHIP_WIDTH} 0)"` : ''}>
      <defs>
        <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" style="stop-color:var(--sail-light)"/><stop offset="1" style="stop-color:var(--sail-shade)"/></linearGradient>
        <linearGradient id="${id}h" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--hull-top)"/><stop offset="1" style="stop-color:var(--hull-low)"/></linearGradient>
        <clipPath id="${id}c"><path d="${HULL}"/></clipPath>
      </defs>
      <path stroke="#7fa0b8" opacity=".8" d="M110 40-8 204M206 6 110 44M206 6 296 52M296 52 350 216"/>
      ${MASTS.map((it) => mast(it, furled, `${id}s`)).join('')}
      <path fill="var(--foam)" d="M128 220c4-16 14-24 30-24h146c14 0 24 8 30 24z"/>
      <path fill="var(--navy-900)" d="M146 214c3-7 7-10 14-10h142c8 0 13 3 17 10z"/>
      <path stroke="var(--foam)" stroke-width="3" d="M168 204v10M196 204v10M224 204v10M252 204v10M280 204v10"/>
      <path fill="url(#${id}h)" d="${HULL}"/>
      <g clip-path="url(#${id}c)">
        <path stroke="#fff" stroke-width="13" d="M-20 206C50 222 120 226 190 226H360"/>
        <path fill="var(--accent)" d="M0 344H360V364H0z"/>
      </g>
      ${lights ? LIGHTS.map(([x, y]) => `<rect fill="var(--light)" x="${x}" y="${y}" width="42" height="30" rx="10"/>`).join('') : ''}
    </g>`
  }

  /** يوزع النوافذ على جسم السفينة، في طوابق بقدر الحاجة، مهما كان عددها. */
  function decks(total) {
    const area = { left: 84, top: 238, width: 248, height: 100 }
    const gap = 6
    const rows = total <= 4 ? 1 : total <= 8 ? 2 : total <= 15 ? 3 : 4
    const columns = Math.ceil(total / rows)
    const used = Math.ceil(total / columns)
    const share = (room, parts) => (room - gap * (parts - 1)) / parts
    const width = Math.min(62, share(area.width, columns))
    const height = Math.min(47, share(area.height, used))
    const top = area.top + (area.height - used * height - (used - 1) * gap) / 2
    return Array.from({ length: total }, (_, i) => {
      const row = Math.floor(i / columns)
      const inRow = Math.min(columns, total - row * columns)
      const start = area.left + (area.width - inRow * width - (inRow - 1) * gap) / 2
      return { x: start + (i % columns) * (width + gap), y: top + row * (height + gap), width, height }
    })
  }

  // ---------------------------------------------------------------- رسم الجزيرة
  /**
   * ما يصنعه العام على الجزيرة. القلعة وسروتان موجودة دائمًا، والعام يضيف ولا ينقص:
   * نافذة لكل شهر فيه إنجاز (12)، وسروة لكل 30 يومًا (8)، وعلم لكل محطة (5)،
   * وصندوق لكل كنز فُتح (3).
   */
  const isleOf = (dates, milestones, treasures) => ({
    windows: new Set(dates.map((date) => date.slice(0, 7))).size,
    cypresses: Math.min(8, 2 + Math.floor(dates.length / 30)),
    flags: Math.min(5, milestones),
    chests: Math.min(3, treasures),
  })

  const ROOFED = [
    [108, 262, 30, 150, 46],
    [150, 290, 24, 120, 34],
    [64, 296, 24, 112, 34],
    [36, 340, 24, 66, 24],
    [182, 340, 26, 66, 26],
  ]
  const FLAT = [
    [88, 328, 34, 80],
    [130, 332, 34, 80],
  ]
  // تضيء من أعلى القلعة إلى أسفلها.
  const WINDOWS = [[108, 274], [150, 302], [64, 308], [108, 298], [150, 326], [64, 332], [88, 342], [130, 346], [46, 384], [170, 384], [70, 384], [146, 384]]
  // x, y, الحجم, خلف القلعة؟
  const CYPRESSES = [
    [228, 436, 1.02, true],
    [18, 440, 0.95, true],
    [196, 452, 0.6, false],
    [50, 450, 0.55, false],
    [258, 456, 0.62, false],
    [-4, 462, 0.72, false],
    [284, 462, 0.48, false],
    [76, 454, 0.4, false],
  ]
  const CHESTS = [[172, 456], [122, 460], [72, 466]]

  const cypress = ([x, y, size]) => `<g transform="translate(${x} ${y}) scale(${size})">
    <path fill="var(--trunk)" d="M-6 0h12v-26H-6z"/>
    <path fill="var(--cypress)" d="M0-190C22-150 30-96 26-46 24-22 14-14 0-14S-24-22-26-46C-30-96-22-150 0-190z"/>
    <path fill="var(--cypress-lit)" d="M0-190C-22-150-30-96-26-46-24-26-17-17-6-15-14-60-14-130 0-190z"/>
    <path stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" opacity=".35" d="M4-150c6 20 8 40 7 58M10-90c4 16 4 32 2 48M-10-110c-3 18-3 34-1 50"/></g>`

  /** الجزيرة: قلعة بين أشجار سرو ضخمة، فوق رمال سوداء. */
  function isleDrawing({ windows, cypresses, flags, chests }) {
    const trees = CYPRESSES.slice(0, cypresses)
    const towers = ROOFED.map(([x, y, w, h, roof], i) => `
      <path fill="var(--stone)" d="M${x - w / 2} ${y}h${w}v${h}h${-w}z"/>
      <path fill="var(--stone-shade)" d="M${x + w * 0.1} ${y}h${w * 0.4}v${h}h${-w * 0.4}z"/>
      <path fill="var(--roof)" d="M${x - w / 2 - 4} ${y}L${x} ${y - roof}L${x + w / 2 + 4} ${y}z"/>
      ${i < flags ? `<path stroke="var(--foam)" stroke-width="1.5" d="M${x} ${y - roof + 2}v-15"/><path fill="var(--accent)" d="M${x} ${y - roof - 13}l-13 4 13 4z"/>` : ''}`)
    const keeps = FLAT.map(([x, y, w, h]) => {
      const s = (w + 6) / 5
      return `<path fill="var(--stone)" d="M${x - w / 2} ${y}h${w}v${h}h${-w}zM${x - w / 2 - 3} ${y + 4}v-10h${s}v5h${s}v-5h${s}v5h${s}v-5h${s}v10z"/>
      <path fill="var(--stone-shade)" d="M${x + w * 0.1} ${y + 4}h${w * 0.4}v${h - 4}h${-w * 0.4}z"/>`
    })
    return `
      <path fill="var(--hill)" d="M-40 462C-10 400 20 376 60 362 110 350 170 352 214 384 256 410 292 436 320 462z"/>
      ${towers.join('')}${keeps.join('')}
      ${trees.filter((it) => it[3]).map(cypress).join('')}
      <path fill="var(--wall)" d="M26 416V364h12v6h12v-6h12v6h12v-6h12v6h12v-6h12v6h12v-6h12v6h12v-6h12v6h12v-6h12v6h12v-6h12v52z"/>
      <path fill="var(--navy-950)" d="M95 418v-22a14 15 0 0 1 28 0v22z"/>
      <path fill="var(--light)" style="filter:drop-shadow(0 0 6px var(--light))" d="M99 418v-21a10 11 0 0 1 20 0v21z"/>
      ${WINDOWS.map(([x, y], i) => `<path fill="var(--${i < windows ? 'light' : 'navy-900'})" d="M${x - 3} ${y + 10}v-7a3 3.5 0 0 1 6 0v7z"/>`).join('')}
      <path fill="var(--grass)" d="M-40 470C14 424 62 414 112 412 170 410 214 420 262 440 300 452 322 460 340 474z"/>
      ${trees.filter((it) => !it[3]).map(cypress).join('')}
      <path fill="var(--sand)" d="M-40 484C40 440 130 440 210 444 280 446 330 462 372 484z"/>
      <path stroke="var(--quiet)" stroke-width="1.5" opacity=".4" d="M-20 466C60 444 150 446 210 450 262 453 300 462 330 470"/>
      ${CHESTS.slice(0, chests).map(([x, y]) => `<g transform="translate(${x} ${y})"><path fill="var(--trunk)" d="M-14-6h28v16h-28z"/><path fill="#6a5440" d="M-14-6c0-11 28-11 28 0z"/><path fill="var(--light)" d="M-3-8h6v9h-6z"/></g>`).join('')}`
  }

  // ---------------------------------------------------------------- أساس العناصر
  class Voyage extends HTMLElement {
    static observedAttributes = ['lang', 'preview']
    #data = {}
    constructor() {
      super()
      this.attachShadow({ mode: 'open' })
    }
    get data() {
      return this.#data
    }
    set data(value) {
      this.#data = value ?? {}
      this.draw()
    }
    connectedCallback() {
      // بيانات أعطيت للعنصر قبل تحميل هذا الملف.
      if (Object.hasOwn(this, 'data')) {
        const early = this.data
        delete this.data
        this.data = early
      } else this.draw()
    }
    attributeChangedCallback() {
      if (this.isConnected) this.draw()
    }
    get arabic() {
      const lang = this.closest('[lang]')?.getAttribute('lang') || 'ar'
      return !lang.toLowerCase().startsWith('en')
    }
    get words() {
      return this.arabic ? WORDS.ar : WORDS.en
    }
    /** أرقام 0-9 والتقويم الميلادي في اللغتين. */
    format(date, options) {
      const [y, m, d] = date.split('-').map(Number)
      return new Intl.DateTimeFormat(this.arabic ? 'ar-u-ca-gregory-nu-latn' : 'en', options).format(new Date(y, m - 1, d))
    }
    tell(name, detail) {
      this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }))
    }
    paint(css, html) {
      this.shadowRoot.innerHTML = `<style>${COLOURS}${css}</style><div dir="${this.arabic ? 'rtl' : 'ltr'}">${html}</div>`
    }
    /** يقرأ بيانات العام مرة واحدة، بالشكل الذي ترسم منه الخريطة والوصول. */
    readYear() {
      const today = this.data.today ?? deviceDate()
      const year = String(this.data.year ?? today.slice(0, 4))
      const inYear = (date) => typeof date === 'string' && date.startsWith(`${year}-`)
      const days = new Map(Object.entries(this.data.days ?? {}).filter(([date, n]) => inYear(date) && n > 0))
      const milestones = (this.data.milestones ?? []).filter(inYear)
      const treasures = (this.data.treasures ?? [])
        .filter((it) => inYear(it.date))
        .sort((a, b) => (a.date < b.date ? -1 : 1))
      const opened = treasures.filter((it) => it.opened).length
      const isle = isleOf([...days.keys()], milestones.length, opened)
      const name = String(this.data.name ?? '')
      // السفينة تصل دائمًا في آخر يوم. أما عام لم يُستعمل فيه شيء فلا رحلة له.
      const arrived =
        today >= `${year}-12-31` && (today.startsWith(year) || days.size > 0 || name !== '')
      return { today, year, days, milestones, treasures, opened, isle, name, arrived }
    }
  }

  // ---------------------------------------------------------------- <voyage-ship>
  class VoyageShip extends Voyage {
    #chosen = null
    draw() {
      const cabins = this.data.cabins ?? []
      const mirrored = !this.arabic
      const places = decks(cabins.length).map((place, _, all) => {
        const row = all.filter((it) => it.y === place.y)
        const ends = row[0].x + row.at(-1).x
        // تبدأ من مؤخرة السفينة، حيث تبدأ القراءة، في اللغتين.
        return { ...place, x: mirrored ? SHIP_WIDTH - ends - place.width + place.x : ends - place.x }
      })
      const index = cabins.findIndex((it) => String(it.id) === this.#chosen)
      const windows = cabins.map((cabin, i) => {
        const { x, y, width: w, height: h } = places[i]
        const done = clamp(Number(cabin.done) || 0, 0, 1)
        const middle = x + w / 2
        const inside =
          i === index
            ? `<text class="icon" x="${middle}" y="${y + h / 2}" font-size="${Math.min(20, h * 0.55)}" text-anchor="middle" dominant-baseline="central">${safe(cabin.icon)}</text>`
            : `<path class="bars" d="M${middle} ${y + 2.5}v${h - 5}M${x + 2.5} ${y + h * 0.42}h${w - 5}"/>`
        return `<g class="cabin ${i === index ? 'chosen' : ''} ${done === 1 ? 'full' : ''}" data-index="${i}" tabindex="0" role="button" aria-pressed="${i === index}" aria-label="${safe(cabin.name)}" style="--glass:${safeColour(cabin.color)};--lamp:${0.16 + done * 0.84}">
          <rect class="frame" x="${x}" y="${y}" width="${w}" height="${h}" rx="${h * 0.3}"/>
          <rect class="glass" x="${x + 2.5}" y="${y + 2.5}" width="${w - 5}" height="${h - 5}" rx="${h * 0.24}"/>${inside}</g>`
      })
      let plate = ''
      if (index >= 0) {
        const letters = [...String(cabins[index].name ?? '')]
        const name = letters.length > 24 ? `${letters.slice(0, 23).join('')}…` : letters.join('')
        const w = Math.max(70, [...name].length * 9 + 34)
        const at = clamp(places[index].x + places[index].width / 2, w / 2 - 14, 356 - w / 2)
        plate = `<g class="plate" style="--glass:${safeColour(cabins[index].color)}"><rect x="${at - w / 2}" y="207" width="${w}" height="26" rx="13"/><text x="${at}" y="225" text-anchor="middle">${safe(name)}</text></g>`
      }
      this.paint(
        `
        svg { max-inline-size: 27rem }
        .afloat { transform-origin: 171px 360px; animation: sway 7s ease-in-out infinite alternate }
        @keyframes sway { from { rotate: -.6deg } to { rotate: .6deg } }
        .cabin { cursor: pointer; outline: none }
        .frame { fill: var(--navy-950); stroke: var(--foam); stroke-width: 1.5 }
        .cabin:hover .frame, .cabin:focus-visible .frame, .chosen .frame { stroke-width: 3.5 }
        .glass { fill: var(--light); fill-opacity: var(--lamp) }
        .full .glass { filter: drop-shadow(0 0 7px var(--light)) }
        .chosen .glass { fill: var(--glass); fill-opacity: 1; filter: drop-shadow(0 0 8px var(--glass)) }
        .bars { stroke: var(--navy-950); stroke-width: 2.5 }
        .icon, .plate text { fill: var(--navy-950) }
        .icon, .plate { pointer-events: none }
        .plate rect { fill: var(--glass); stroke: var(--navy-950); stroke-width: 3 }
        .plate text { font-size: 15px; font-weight: 500 }`,
        `<svg viewBox="-22 -14 386 376" fill="none">
          <defs><linearGradient id="sea" gradientUnits="userSpaceOnUse" x1="-22" x2="364">${[0, 1, 1, 0].map((o, i) => `<stop offset="${[0, 0.12, 0.88, 1][i]}" style="stop-color:var(--water);stop-opacity:${o}"/>`).join('')}</linearGradient></defs>
          <g class="afloat">${shipDrawing({ mirrored })}${windows.join('')}${plate}</g>
          <path fill="url(#sea)" d="M-60 350q32-12 64 0t64 0 64 0 64 0 64 0 64 0 64 0v26H-60z"/>
        </svg>`,
      )
      const choose = (i) => {
        const id = String(cabins[i].id)
        const closing = this.#chosen === id
        this.#chosen = closing ? null : id
        this.draw()
        this.shadowRoot.querySelector(`[data-index="${i}"]`)?.focus({ preventScroll: true })
        this.tell('cabin', { id: closing ? null : cabins[i].id })
      }
      for (const cabin of this.shadowRoot.querySelectorAll('.cabin')) {
        const i = Number(cabin.dataset.index)
        cabin.addEventListener('click', () => choose(i))
        cabin.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          choose(i)
        })
      }
    }
  }

  // ---------------------------------------------------------------- <voyage-chart>
  class VoyageChart extends Voyage {
    draw() {
      const { words, arabic } = this
      const { today, year, days, milestones, treasures, isle, arrived } = this.readYear()
      const at = (x) => (arabic ? 360 - x : x)
      // المكان تاريخ: الشهر إلى الشمال، واليوم بعرض الخريطة.
      const place = (date) => ({ x: at(29 + (across(date) - 1) * 8.9), y: 466 - (north(date) - 1) * 30 })
      const passed = today.startsWith(year) ? north(today) / 12 : 0 // كل شهر يزيح بعض الضباب.
      const next = treasures.find((it) => !it.opened)

      const grid = [1, 6, 11, 16, 21, 26, 31].map((day) => {
        const { x } = place(`${year}-01-${pad(day)}`)
        return `<path class="line" d="M${x} 118V476"/><text x="${x}" y="492" text-anchor="middle">${day}°</text>`
      })
      const island = arrived
        ? `<g transform="translate(22 -44) scale(.32)">${isleDrawing(isle)}</g>`
        : `<path fill="var(--roof)" style="opacity:${0.35 + passed * 0.5}" d="M8 108C22 88 36 78 46 76V56l5-9 5 9v6h5V36l7-13 7 13v26h5v-8l5-9 5 9v22c16 4 28 14 38 32zM26 92V66c0-10 3-18 6-24 3 6 6 14 6 24v26zM98 88V58c0-12 4-22 8-28 4 6 8 16 8 28v36z"/>
          <g style="opacity:${1 - passed * 0.75}" fill="url(#mist)"><ellipse cx="70" cy="86" rx="92" ry="26"/><ellipse cx="96" cy="56" rx="66" ry="22"/><ellipse cx="40" cy="60" rx="54" ry="20"/></g>`
      const rows = monthsOf(year).map((month) => {
        const dates = daysOf(month)
        const { y } = place(dates[0])
        const over = dates.at(-1) <= today
        const label = this.format(dates[0], { month: 'long' })
        return `<g class="month" data-month="${month}" tabindex="0" role="button" aria-label="${label}">
          <rect class="area" x="2" y="${y - 15}" width="356" height="30" rx="8"/>
          <text x="${at(13)}" y="${y + 4}" text-anchor="middle">${north(month)}°</text>
          ${dates
            .map((date) => {
              const done = days.get(date) ?? 0
              return `<circle class="${done ? 'done' : date <= today ? 'calm' : 'ahead'}" cx="${place(date).x}" cy="${y}" r="${done ? 2 + Math.min(done, 5) * 0.35 : 1.1}"/>`
            })
            .join('')}
          <g transform="translate(${at(307)} ${y})" ${over ? '' : 'opacity=".35"'}><path fill="var(--foam)" d="M-2.5-5h5L4 7h-8z"/><circle cy="-7.5" r="2.8" ${over ? 'fill="var(--light)" style="filter:drop-shadow(0 0 3px var(--light))"' : 'fill="var(--navy-950)"'}/></g>
          <text class="name" x="${at(337)}" y="${y + 4}" text-anchor="middle">${this.format(dates[0], { month: 'short' })}</text></g>`
      })
      const stars = [...new Set(milestones)].map((date) => {
        const { x, y } = place(date)
        return `<path class="star" transform="translate(${x} ${y})" d="${STAR}"/>`
      })
      const crosses = treasures.map((it) => {
        const { x, y } = place(it.date)
        const d = `m${x - 4.5} ${y - 4.5} 9 9m0-9-9 9`
        return `<path class="ground" d="${d}"/><path class="cross ${it.opened ? 'opened' : ''}" d="${d}"/>${it === next ? `<circle stroke="var(--brass)" stroke-width="1.2" cx="${x}" cy="${y}" r="10.5"/>` : ''}`
      })
      const now = today.startsWith(year) && !arrived ? place(today) : null

      this.paint(
        `
        svg { max-inline-size: 34rem; overflow: visible }
        text { fill: var(--quiet); font-size: 11px }
        .name { fill: var(--foam) }
        .line { stroke: var(--line); stroke-width: .7; opacity: .7 }
        .month { cursor: pointer; outline: none }
        .area { fill: transparent }
        .month:hover .area, .month:focus-visible .area { fill: var(--navy-800); opacity: .6 }
        .done { fill: var(--accent) } .calm { fill: var(--quiet); opacity: .6 } .ahead { fill: var(--quiet) }
        .marks { pointer-events: none }
        .star { fill: var(--brass); stroke: var(--navy-950); stroke-width: 1.5; paint-order: stroke }
        .ground { stroke: var(--navy-900); stroke-width: 6; stroke-linecap: round }
        .cross { stroke: var(--coral); stroke-width: 2.5; stroke-linecap: round }
        .opened { stroke: var(--brass) }
        p { margin: 1rem 0 0 }`,
        `<svg viewBox="0 0 360 500" fill="none" role="group" aria-label="${words.chart}">
          <defs><radialGradient id="mist"><stop offset="0" style="stop-color:var(--quiet);stop-opacity:.85"/><stop offset="1" style="stop-color:var(--quiet);stop-opacity:0"/></radialGradient></defs>
          ${grid.join('')}
          <g ${arabic ? '' : 'transform="matrix(-1 0 0 1 360 0)"'}>${island}</g>
          <g transform="translate(${at(38)} 52)"><circle stroke="var(--shell)" r="17"/><path fill="var(--brass)" transform="scale(1.7)" d="${STAR}"/></g>
          ${arrived ? '' : `<text x="${at(120)}" y="100" text-anchor="middle">${words.unseen}</text>`}
          ${rows.join('')}
          <g class="marks">${stars.join('')}${crosses.join('')}
          ${now ? `<g transform="translate(${now.x - 17} ${now.y - 31}) scale(.1)">${shipDrawing({ lights: true, mirrored: !arabic })}</g>` : ''}</g>
        </svg>
        <p>${words.days(days.size)}</p>
        ${next ? `<p>${safe(words.next(next.title || words.chest, words.place(north(next.date), across(next.date))))}</p>` : ''}`,
      )
      for (const row of this.shadowRoot.querySelectorAll('.month')) {
        const open = () => this.tell('month', { month: row.dataset.month })
        row.addEventListener('click', open)
        row.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          open()
        })
      }
    }
  }

  // ---------------------------------------------------------------- <voyage-arrival>
  class VoyageArrival extends Voyage {
    draw() {
      const { words, arabic } = this
      // لا يُعاد الرسم أثناء كتابة الاسم، فلا يضيع حرف.
      if (this.shadowRoot.activeElement?.matches('input')) return
      const { year, days, milestones, opened, isle, name, arrived } = this.readYear()
      if (!arrived && !this.hasAttribute('preview')) {
        this.shadowRoot.innerHTML = ''
        return
      }
      const last = `${year}-12-31`
      const waves = 'q28-12 56 0t56 0 56 0 56 0 56 0 56 0 56 0 56 0'
      this.paint(
        `
        svg { max-inline-size: 40rem; border-radius: 1rem; background: linear-gradient(var(--sky-top), var(--sky-low)) }
        h2 { margin: 0; font-size: 1.75em; font-weight: 500 }
        p { margin: .75rem 0 }
        .quiet { color: var(--quiet); font-size: .875em }
        .ship { transform-origin: 300px 490px; animation: rest 6s ease-in-out infinite alternate }
        @keyframes rest { from { rotate: -.7deg } to { rotate: .7deg } }
        label { display: grid; gap: .5rem; margin-block: 1.25rem; font-weight: 500 }
        input { box-sizing: border-box; inline-size: 100%; min-block-size: 2.75rem; padding: .5rem .875rem; border: 1px solid #7395af; border-radius: .75rem; background: var(--navy-950); color: inherit; font: inherit; font-size: max(1em, 16px) }
        input::placeholder { color: var(--quiet) }
        input:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px }`,
        `<h2>${words.arrived}</h2>
        <p class="quiet">${this.format(last, { day: 'numeric', month: 'long', year: 'numeric' })} · ${words.place(12, 31)}</p>
        <svg viewBox="0 196 390 340" fill="none" aria-hidden="true">
          <g ${arabic ? '' : 'transform="matrix(-1 0 0 1 390 0)"'}>
            <circle fill="var(--light)" opacity=".8" cx="304" cy="250" r="24"/>
            ${[[30, 230, 1], [232, 222, 0.8], [356, 306, 0.7]].map(([x, y, s]) => `<path fill="var(--light)" transform="translate(${x} ${y}) scale(${s})" d="${STAR}"/>`).join('')}
            ${isleDrawing(isle)}
            <path fill="var(--sea-far)" d="M-20 488${waves}V540H-20z"/>
            <g class="ship"><g transform="translate(222 330) scale(.46)">${shipDrawing({ furled: true, lights: true })}</g></g>
            <path fill="var(--sea-near)" d="M-40 496${waves}V540H-40z"/>
          </g>
        </svg>
        <label>${words.name}<input maxlength="80" placeholder="${words.hint}" value="${safe(name)}"></label>
        <p>${words.days(days.size)} · ${words.milestones(milestones.length)} · ${words.treasures(opened)}</p>
        <p class="quiet">${words.about}</p>`,
      )
      const input = this.shadowRoot.querySelector('input')
      input.addEventListener('change', () => {
        this.data.name = input.value.trim()
        this.tell('name', { year: Number(year), name: input.value.trim() })
      })
    }
  }

  // لا يتعارض مع عناصر موجودة بالاسم نفسه، ولا يتعطل إن أُضيف الملف مرتين.
  const elements = { 'voyage-ship': VoyageShip, 'voyage-chart': VoyageChart, 'voyage-arrival': VoyageArrival }
  for (const [name, element] of Object.entries(elements)) {
    if (!customElements.get(name)) customElements.define(name, element)
  }
})()
