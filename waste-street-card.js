/* Waste Street Card – waste collection calendar as a street scene: bins that are due stand at the kerb.
   Works with any calendar entity (e.g. Waste Collection Schedule, ICS, local calendar).
   MIT License – see LICENSE */
const WST_VERSION = '1.2.0';
// English and German are built in. All other languages of Home Assistant are in waste-street-card-lang.js (made from translations/*.json) and are loaded when needed.
const WST_ALIAS = { 'es-419': 'es', gsw: 'de', nn: 'nb', no: 'nb' };
const WST_CODES = ['af', 'ar', 'bg', 'bn', 'bs', 'ca', 'cs', 'cy', 'da', 'el', 'eo', 'es', 'et', 'eu', 'fa', 'fi', 'fr', 'fy', 'ga', 'gl', 'he', 'hi', 'hr', 'hu', 'hy', 'id', 'is', 'it', 'ja', 'ka', 'ko', 'lb', 'lt', 'lv', 'mk', 'ml', 'ms', 'nb', 'nl', 'pl', 'pt', 'pt-BR', 'ro', 'ru', 'sk', 'sl', 'sq', 'sr', 'sr-Latn', 'sv', 'ta', 'te', 'th', 'tr', 'uk', 'ur', 'vi', 'zh-Hans', 'zh-Hant'];
const WST_CARDS = new Set(), WST_WAIT = {};
const WST_LOAD = (l) => {
  if (WST_WAIT[l]) return;
  WST_WAIT[l] = import(new URL('./waste-street-card-lang.js?v=' + WST_VERSION, import.meta.url)).then((m) => {
    const x = m.load(l); if (!x) return;
    WST_FORM[l] = x.WST_FORM; WST_I18N[l] = x.WST_I18N;
    WST_CARDS.forEach((ref) => { const c = ref.deref(); if (!c) { WST_CARDS.delete(ref); return; } const h = c._hass || c._h; if (h) { c._sig = null; c.hass = h; } });
  }).catch((e) => console.warn('waste-street-card: language file not loaded, texts stay in English', e));
};
const WST_LANG = (h) => {
  const w = String((h && ((h.locale && h.locale.language) || h.language)) || 'en'), l = WST_ALIAS[w] || (WST_CODES.includes(w) ? w : w.split('-')[0]);
  if (WST_I18N[l]) return l;
  if (WST_CODES.includes(l)) WST_LOAD(l);
  return 'en';
};
const WST_I18N = {
  en: { title: 'Waste collection', bins: { bio: 'Organic', paper: 'Paper', recycling: 'Recycling', residual: 'General waste' }, none: 'no date', today: 'today', tomorrow: 'tomorrow', inDays: (n) => `in ${n} days`, loading: 'Loading waste calendar …', pickupToday: 'Collection today:', alsoTomorrow: 'tomorrow:', putOut: 'Put out today:', pickupTomorrow: '(collection tomorrow)', next: 'Next collection:', nothing: 'No dates in the calendar', and: ' and ' },
  de: { title: 'Abfallplan', bins: { bio: 'Bio', paper: 'Papier', recycling: 'Gelbe Tonne', residual: 'Restmüll' }, none: 'kein Termin', today: 'heute', tomorrow: 'morgen', inDays: (n) => `in ${n} Tagen`, loading: 'Lade Abfallkalender …', pickupToday: 'Heute Abholung:', alsoTomorrow: 'morgen:', putOut: 'Heute rausstellen:', pickupTomorrow: '(Abholung morgen)', next: 'Nächste Abholung:', nothing: 'Keine Termine im Kalender', and: ' und ' },
};
// `match` is a case-insensitive regular expression tested against the event title.
const WST_TYPES = [
  { key: 'bio', match: 'bio|organi|orgáni|compost|garden|food waste|gft|umido|déchets verts|végéta', body: '#7a4a21', lid: '#5a3413' },
  { key: 'paper', match: 'papier|paper|pappe|cardboard|karton|carton|carta|cartón|papel', body: '#2f6fd0', lid: '#1f56ad' },
  { key: 'recycling', match: 'gelb|wertstoff|verpackung|recycl|packaging|plasti|plásti|pmd|pbd|emballage|envases|tworzyw', body: '#f2c500', lid: '#d4a900' },
  { key: 'residual', match: 'rest|general|residual|landfill|refuse|rubbish|trash|garbage|ordures|résidu|indifferenziat|zmieszan', body: '#4a4f56', lid: '#1f2226' },
];
// Labels of the visual editor follow the language of the Home Assistant user.
const WST_UI = (o) => { const el = document.querySelector('home-assistant'); return o[WST_LANG(el && el.hass)]; };
const WST_FORM = {
  en: { entity: 'Calendar', title: 'Title', days: 'Days to look ahead', exclude: 'Hide bins', exclude_: 'Pick a bin or type a word from the event title', bio: 'Organic', paper: 'Paper', recycling: 'Recycling', residual: 'General waste' },
  de: { entity: 'Kalender', title: 'Titel', days: 'Tage vorausschauen', exclude: 'Tonnen ausblenden', exclude_: 'Tonne wählen oder ein Wort aus dem Termin eintippen', bio: 'Bio', paper: 'Papier', recycling: 'Gelbe Tonne', residual: 'Restmüll' },
};
const WST_CAL = /abfall|m(ü|u|ue)ll|tonne|entsorg|waste|trash|garbage|rubbish|refuse|recycl|bin_?(day|collection)|afval|d(é|e)chet|poubelle|basura|residuos|rifiuti|odpad|avfall|affald/i;
const wstIsCal = (h, id) => { const s = h && h.states && h.states[id]; return !!s && id.startsWith('calendar.') && WST_CAL.test(id + ' ' + ((s.attributes && s.attributes.friendly_name) || '')); };
// Numbers and times follow the user's Home Assistant profile (number format, 12/24 hours).
let WST_F = { n: 'en', t: {} }, WST_L = null;
const WST_SYNC = (h) => {
  const l = (h && h.locale) || null; if (!l || l === WST_L) return; WST_L = l;
  const num = { comma_decimal: 'en-US', decimal_comma: 'de', space_comma: 'fr', quote_decimal: 'de-CH', system: undefined }, f = l.number_format in num ? num[l.number_format] : l.language || 'en';
  let n = f; try { new Intl.NumberFormat(f); } catch (e) { n = 'en'; }
  WST_F = { n, t: l.time_format === '12' ? { hour: 'numeric', hour12: true } : l.time_format === '24' ? { hourCycle: 'h23' } : {} };
};
// Accessibility: keyboard operation, names for screen readers, visible focus, no motion when the system asks for it.
const WST_A11Y = (card, o) => {
  if (!card._i18n) { card._i18n = true; WST_CARDS.add(new WeakRef(card)); }
  const root = card.shadowRoot; if (!root || root._a11y) return; root._a11y = true;
  try { const s = new CSSStyleSheet(); s.replaceSync('@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}svg{direction:ltr}:is(button,a,input,select,[tabindex]):focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:-2px}'); root.adoptedStyleSheets = [...root.adoptedStyleSheets, s]; } catch (e) { /* old browser */ }
  const all = (q) => (q ? [...root.querySelectorAll(q)] : []), set = (e, k, v) => { if (v && !e.hasAttribute(k)) e.setAttribute(k, v); }, txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
  const foc = () => all('button,a[href],input,select,[tabindex="0"]');
  // Name of a field or group: the label in front of it; for a switch the chosen side.
  const before = (e) => { for (let n = e; n && n !== root; n = n.parentNode) for (let p = n.previousElementSibling; p; p = p.previousElementSibling) if (p.matches(o.label)) return txt(p.querySelector('.on') || p); return ''; };
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  let last = null;
  // Right-to-left languages: a number and its unit stay together and in their order.
  const ltr = () => {
    if (getComputedStyle(card).direction !== 'rtl') return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode);
    const unit = '(?:°[CF]?|%|mph|km\\/h|m\\/s|kn|Bft|mm|cm|in|hPa|mbar|inHg|mmHg|kPa|psi|kg|g|AM|PM|min|h|s)(?:\\/h)?(?![A-Za-z])(?:\\s?\\/\\s?3\\s?h)?', num = '\\d(?:[\\d.,:/–]*\\d)?'; const re = new RegExp(`(?<![\\w.,])(?:[-+−]?${num}\\s?${unit}|[-+−]${num})|°[CF]`, 'g');
    l.forEach((n) => { if (/[\d°]/.test(n.data) && !n.data.includes('\u2066') && !n.parentNode.closest('style,svg,option')) n.data = n.data.replace(re, '\u2066$&\u2069'); });
  };
  const run = () => {
    ltr();
    all(o.keys).forEach((e) => { if (!e.matches('button,a')) { set(e, 'tabindex', '0'); set(e, 'role', 'button'); } });
    all(o.toggles).forEach((e) => set(e, 'aria-pressed', String(e.classList.contains('on'))));
    all(o.hide).forEach((e) => set(e, 'aria-hidden', 'true'));
    all(o.alert).forEach((e) => set(e, 'role', 'alert'));
    if (o.label) { all('input:not([type=checkbox]),select').forEach((e) => set(e, 'aria-label', before(e))); all(o.groups).forEach((e) => { set(e, 'role', 'group'); set(e, 'aria-label', before(e)); }); }
    all('svg').forEach((e) => { const n = o.svg ? o.svg(e, txt, card) : ''; if (n) { set(e, 'role', 'img'); set(e, 'aria-label', n); } else if (!e.hasAttribute('role')) set(e, 'aria-hidden', 'true'); });
    if (o.more) o.more(root, set, card);
    if (calm) all('animate,animateTransform,animateMotion').forEach((e) => e.remove());
    // The card is redrawn on updates: give the focus back to the same control.
    if (last && !last.el.isConnected && !root.activeElement) { const n = foc()[last.i]; if (n && n.tagName === last.el.tagName) setTimeout(() => { if (n.isConnected && !root.activeElement) n.focus({ preventScroll: true }); }); else last = null; }
  };
  root.addEventListener('focusin', (e) => { last = { el: e.target, i: foc().indexOf(e.target) }; });
  root.addEventListener('focusout', (e) => { const el = e.target; setTimeout(() => { if (last && last.el === el && el.isConnected) last = null; }); });
  root.addEventListener('keydown', (e) => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && o.keys && t.matches(o.keys) && !t.matches('button,a')) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); } });
  new MutationObserver(run).observe(root, { childList: true });  new MutationObserver(ltr).observe(root, { childList: true, subtree: true }); run();
};
class WasteStreetCard extends HTMLElement {
  static getStubConfig(h) { const c = Object.keys((h && h.states) || {}).filter((i) => i.startsWith('calendar.')); return { entity: c.find((i) => wstIsCal(h, i)) || c[0] || '' }; }
  static getConfigForm() {
    const T = WST_UI(WST_FORM);
    return {
      schema: [
        { name: 'entity', required: true, selector: { entity: { filter: { domain: 'calendar' } } } },
        { name: 'title', selector: { text: {} } },
        { name: 'days', selector: { number: { mode: 'box', min: 1, max: 365 } } },
        { name: 'exclude', selector: { select: { multiple: true, custom_value: true, options: ['bio', 'paper', 'recycling', 'residual'].map((value) => ({ value, label: T[value] })) } } },
      ],
      computeLabel: (s) => T[s.name], computeHelper: (s) => T[s.name + '_'],
    };
  }
  setConfig(c) {
    if (!c || !c.entity) throw new Error('entity (calendar) is required');
    this._c = c; this._ev = null; this._last = 0; this._state = null;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); WST_A11Y(this, { keys: '.ti, style + ha-card > .hd:first-child', svg: (e, t) => [...e.querySelectorAll('text')].map(t).filter(Boolean).join(', ') });
  }
  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, rows: 'auto', min_columns: 9 }; }

  set hass(h) { WST_SYNC(h);
    this._hass = h;
    const st = h.states[this._c.entity], s = st ? st.state + (st.attributes.start_time || '') : 'x';
    if (Date.now() - this._last > 1800000 || s !== this._state) { this._state = s; this._last = Date.now(); this._load(); }
    if (!this._drawn || this._lang !== WST_LANG(h)) this._render();
  }

  async _load() {
    try {
      const a = new Date(); a.setHours(0, 0, 0, 0);
      const b = new Date(a.getTime() + (this._c.days || 60) * 864e5);
      this._ev = await this._hass.callApi('GET', `calendars/${encodeURIComponent(this._c.entity)}?start=${encodeURIComponent(a.toISOString())}&end=${encodeURIComponent(b.toISOString())}`);
    } catch (e) { console.warn('waste-street-card', e); this._ev = this._ev || []; }
    this._render();
  }

  _render() {
    if (!this.shadowRoot || !this._hass) return;
    this._drawn = true; this._lang = WST_LANG(this._hass);
    const c = this._c, T = WST_I18N[this._lang], loc = (this._hass.locale && this._hass.locale.language) || this._hass.language || 'en';
    const re = (m) => { try { return new RegExp(m, 'i'); } catch (e) { return new RegExp(String(m).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); } };
    const types = (c.types || WST_TYPES).map((t) => ({ ...t, label: t.label || T.bins[t.key] || t.key || t.match }))
      .filter((t) => !(c.exclude || []).some((x) => re(x).test((t.key || '') + ' ' + t.label + ' ' + t.match)));
    const now = new Date(), day0 = new Date(now); day0.setHours(0, 0, 0, 0);
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
    const when = (e) => new Date(e.start.dateTime || e.start.date + 'T00:00:00');
    const until = (e) => (e.end ? new Date(e.end.dateTime || e.end.date + 'T00:00:00') : new Date(when(e).getTime() + 864e5));
    const evs = (this._ev || []).filter((e) => e.start && until(e) > now).sort((p, q) => when(p) - when(q));
    // Bins sorted by their next collection: the next one stands on the left.
    const bins = types.map((t) => {
      const e = evs.find((x) => re(t.match).test(x.summary || ''));
      if (!e) return { t, d: null };
      const w = when(e), wd = new Date(w); wd.setHours(0, 0, 0, 0);
      return { t, d: Math.round((wd - day0) / 864e5), w };
    }).sort((p, q) => (p.d == null ? 1e9 : p.d) - (q.d == null ? 1e9 : q.d));
    const fmt = (w) => w.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'numeric' });
    const rel = (b) => (b.d == null ? T.none : b.d === 0 ? T.today : b.d === 1 ? T.tomorrow : b.d < 7 ? T.inDays(b.d) : fmt(b.w));
    const out = bins.filter((b) => b.d === 0 || b.d === 1), today = out.filter((b) => b.d === 0), tomorrow = out.filter((b) => b.d === 1);
    const names = (a) => a.map((b) => b.t.label).join(T.and);
    let head;
    if (!this._ev) head = T.loading;
    else if (today.length) head = `<b>${T.pickupToday}</b> ${esc(names(today))}${tomorrow.length ? ` · ${T.alsoTomorrow} ${esc(names(tomorrow))}` : ''}`;
    else if (tomorrow.length) head = `<b>${T.putOut}</b> ${esc(names(tomorrow))} ${T.pickupTomorrow}`;
    else { const nx = bins.find((b) => b.d != null); head = nx ? `${T.next} <b>${esc(nx.t.label)}</b>, ${rel(nx)} (${fmt(nx.w)})` : T.nothing; }
    const n = Math.max(1, bins.length), W = 400;
    const bin = (t) => `<polygon points="-11,-34 11,-34 9,0 -9,0" fill="${esc(t.body)}"/><line x1="-8" y1="-26" x2="8" y2="-26" stroke="rgba(255,255,255,.18)" stroke-width="1.5"/><rect x="-13" y="-40" width="26" height="7" rx="2.5" fill="${esc(t.lid)}"/><rect x="10" y="-38" width="6" height="3" rx="1" fill="${esc(t.lid)}"/><circle cx="7" cy="-1" r="4.2" fill="#15171a"/><circle cx="7" cy="-1" r="1.4" fill="#8a8f96"/>`;
    let s = '';
    for (let x = 6; x < W; x += 16) s += `<path d="M${x},92V62l4,-5l4,5V92Z" class="fe"/>`;
    s += '<line x1="0" y1="70" x2="400" y2="70" class="ra"/><line x1="0" y1="84" x2="400" y2="84" class="ra"/>';
    s += '<rect x="0" y="94" width="400" height="66" class="sw"/><rect x="0" y="160" width="400" height="52" class="st"/><line x1="0" y1="160" x2="400" y2="160" class="cu"/><line x1="0" y1="200" x2="400" y2="200" class="ml"/>';
    bins.forEach((b, i) => {
      const x = W * (i + 0.5) / n, isOut = b.d === 0 || b.d === 1;
      if (isOut) s += `<g transform="translate(${x},157)"><g class="out" style="animation-delay:${i * 0.25}s">${bin(b.t)}</g></g>`;
      else s += `<g transform="translate(${x},96) scale(.8)" opacity="${b.d == null ? 0.35 : 1}">${bin(b.t)}</g>`;
      const y = isOut ? 176 : 112;
      s += `<text x="${x}" y="${y}" text-anchor="middle" class="la${isOut ? ' hi' : ''}">${esc(b.t.label)}</text><text x="${x}" y="${y + 12}" text-anchor="middle" class="lb${isOut ? ' hi' : ''}">${rel(b)}</text>`;
    });
    if (today.length) s += '<g class="tr"><rect x="0" y="-22" width="34" height="20" rx="2" fill="#e8772e"/><rect x="34" y="-16" width="14" height="14" rx="2" fill="#d9d9d9"/><rect x="37" y="-13" width="8" height="6" fill="#6fb7e8"/><circle cx="9" cy="0" r="4.5" fill="#15171a"/><circle cx="38" cy="0" r="4.5" fill="#15171a"/></g>';
    this.shadowRoot.innerHTML = `<style>
ha-card{padding:12px 12px 8px;overflow:hidden;cursor:pointer}
.ti{font-size:20px;padding:2px 4px 6px}
.hd{font-size:14px;padding:0 4px 8px}
.hd b{color:var(--primary-color,#03a9f4);color:color-mix(in srgb,var(--primary-color,#03a9f4) 50%,var(--primary-text-color,#212121))}
svg{display:block;width:100%;height:auto}
.fe{fill:var(--secondary-background-color,#e6e6e6);stroke:var(--divider-color,#bdbdbd);stroke-width:1}
.ra{stroke:var(--divider-color,#bdbdbd);stroke-width:3}
.sw{fill:rgba(128,128,128,.10)}.st{fill:rgba(70,74,80,.45)}
.cu{stroke:rgba(128,128,128,.7);stroke-width:2}.ml{stroke:rgba(255,255,255,.75);stroke-width:2;stroke-dasharray:14 12}
.la{font-size:10px;font-weight:600;fill:var(--primary-text-color,#222)}
.lb{font-size:9.5px;fill:var(--secondary-text-color,#666)}
.lb.hi{fill:var(--primary-text-color,#222);font-weight:700}
.out{animation:roll 1.4s ease-out both}
@keyframes roll{from{transform:translate(0,-61px) scale(.8)}to{transform:translate(0,0) scale(1)}}
.tr{animation:drive 14s linear infinite}
@keyframes drive{from{transform:translate(-60px,207px)}to{transform:translate(420px,207px)}}
</style><ha-card>${c.title === '' ? '' : `<div class="ti">${esc(c.title != null ? c.title : T.title)}</div>`}<div class="hd">${head}</div><svg viewBox="0 50 400 162">${s}</svg></ha-card>`;
    // Long names in some languages: squeeze the text so that it stays within its bin's space.
    const room = W / n - 6;
    const fit = () => this.shadowRoot.querySelectorAll('.la,.lb').forEach((t) => { if (!t.hasAttribute('textLength') && t.getComputedTextLength() > room) { t.setAttribute('textLength', room.toFixed(0)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } });
    requestAnimationFrame(() => { fit(); setTimeout(fit, 300); }); // ha-card draws its content a moment later
    this.shadowRoot.querySelector('ha-card').addEventListener('click', () => this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: c.entity }, bubbles: true, composed: true })));
  }
}
if (!customElements.get('waste-street-card')) customElements.define('waste-street-card', WasteStreetCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'waste-street-card')) window.customCards.push({ type: 'waste-street-card', name: 'Waste Street Card', description: 'Waste collection calendar as a street scene', preview: true, documentationURL: 'https://github.com/matthiasnattke/waste-street-card', getEntitySuggestion: (h, id) => (wstIsCal(h, id) ? { config: { type: 'custom:waste-street-card', entity: id } } : null) });
console.info(`%c WASTE-STREET-CARD %c ${WST_VERSION} `, 'color:#fff;background:#2f6fd0;font-weight:700', 'color:#2f6fd0;background:#fff');
{ const el = document.querySelector('home-assistant'); if (el && el.hass) WST_LANG(el.hass); }
