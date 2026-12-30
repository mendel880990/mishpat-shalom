const CITIES=[["eilat","אילת",29.55,34.9333,22],["ashdod","אשדוד",31.8,34.65,22],["ashkelon","אשקלון",31.6667,34.5667,22],["beersheva","באר שבע",31.25,34.7833,30],["bneibrak","בני ברק",32.0833,34.8333,22],["holon","חולון",32.0167,34.7833,22],["haifa","חיפה",32.8167,34.9833,30],["tiberias","טבריה",32.8,35.5,22],["jerusalem","ירושלים",31.7667,35.2333,40],["kfarchabad","כפר חב״ד",31.9833,34.85,22],["lod","לוד",31.95,34.9,22],["migdal","מגדל העמק",32.6667,35.2333,22],["netanya","נתניה",32.3333,34.85,22],["petach","פתח תקווה",32.0833,34.7667,40],["safed","צפת",33,35.5,22],["malachi","קריית מלאכי",31.7167,34.7167,22],["shmona","קריית שמונה",33.2,35.5667,22],["rishon","ראשון לציון",31.9667,34.8,22],["telaviv","תל אביב",32.0833,34.7667,22]];
// Times of the day by the Chabad method, as on the Tzach site (chabad.org.il, the "Hitkashrut" formula). Own calculation, no outside service.
// How low the centre of the sun is, in degrees from straight up:
const SUN = { day: 90.78, early: 115.9, late: 105.99, talit: 101.5, stars: 95.88, shabbat: 98.5, horizon: 90 + 50 / 60 };
const rad = Math.PI / 180, sin = (x) => Math.sin(x * rad), cos = (x) => Math.cos(x * rad);
// Hours between UTC and Israel on a date (2 in winter, 3 in summer)
const offset = (d) => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hourCycle: 'h23' }).format(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 10))) - 10;
// Rise and set, in hours of the Israeli clock, for a given depth of the sun. The Naval Observatory almanac formula, which the Tzach site uses too:
// more exact ones exist, but they differ from the Tzach times by up to two minutes.
// The Tzach site counts the days one ahead (it shows tomorrow's times, up to a minute and a half off). The rabbi asked for its times, so we do the same.
// For the exact day, set AHEAD to 0.
const AHEAD = 1, ROUND = 0.01745 / rad; // ROUND: the shortened number for pi used there
const turn = (x, full) => ((x % full) + full) % full;
function sun(d, [lat, lng], zenith, off = offset(d)) {
  const day = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5 + AHEAD;
  return [6, 18].map((guess) => {
    const t = day + (guess - lng / 15) / 24, m = 0.9856020 * t - 3.28900, long = turn(m + 1.916 * sin(m) + 0.02 * sin(2 * m) + 282.63378, 360);
    const ascension = turn(Math.atan2(0.91746 * sin(long), cos(long)) / rad, 360) / 15, dec = Math.asin(0.39782 * sin(long)) / rad;
    const angle = Math.acos((cos(zenith * ROUND) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat))) / rad;
    return turn((guess === 6 ? 360 - angle : angle) / 15 + ascension - 0.0657099 * t - 6.62202 - lng / 15 + off, 24);
  });
}
const hhmm = (t) => { const m = Math.floor(t * 60 + 0.5); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
function zmanim(d, place) {
  const at = (k) => sun(d, place, SUN[k]), [rise, set] = at('day'), hour = (set - rise) / 12;
  return [
    ['עלות השחר (לדעה המקדימה)', at('early')[0]], ['עלות השחר (לדעה המאחרת)', at('late')[0]], ['זמן ציצית ותפילין', at('talit')[0]], ['הנץ החמה', rise, 1],
    ['סוף זמן קריאת שמע', rise + hour * 3 - 2 / 60, 1], ['סוף זמן תפילה', rise + hour * 4, 1], ['חצות היום', rise + hour * 6], ['מנחה גדולה', rise + hour * 6 + Math.max(hour, 1) / 2],
    ['מנחה קטנה', rise + hour * 9.5], ['פלג המנחה', rise + hour * 10.75], ['שקיעה', set, 1], ['צאת הכוכבים', at('stars')[1]],
  ].map(([n, t, main]) => ({ n, t: hhmm(t), main }));
}
const candles = (d, place, before) => hhmm(sun(d, place, SUN.horizon)[1] - before / 60);
const shabbatOut = (d, place) => hhmm(sun(d, place, SUN.shabbat)[1]);
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], BASE = document.body.dataset.base;
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* menu and accessibility */
const burger = $('.burger'); burger.onclick = () => burger.setAttribute('aria-expanded', $('#menu').classList.toggle('open'));
const box = $('#a11y-box'), root = document.documentElement;
const paint = () => { $$('[data-opt]', box).forEach((b) => b.setAttribute('aria-pressed', !!root.dataset[b.dataset.opt])); $$('[data-text]', box).forEach((b) => b.setAttribute('aria-pressed', (root.dataset.text || '') === b.dataset.text)); };
const save = () => { const o = {}; for (const k of ['text', 'contrast', 'links', 'still']) if (root.dataset[k]) o[k] = root.dataset[k]; store.set('nach-a11y', JSON.stringify(o)); paint(); };
$('#a11y').onclick = () => { paint(); box.showModal(); };
box.onclick = (e) => { const b = e.target.closest('button'); if (e.target === box || (b && 'close' in b.dataset)) return box.close(); if (!b) return; const d = root.dataset;
  if (b.dataset.opt) d[b.dataset.opt] ? delete d[b.dataset.opt] : (d[b.dataset.opt] = 1); else if ('text' in b.dataset) b.dataset.text ? (d.text = b.dataset.text) : delete d.text; else for (const k of ['text', 'contrast', 'links', 'still']) delete d[k]; if (d.still) root.classList.remove('rv-on'); save(); };

/* dark is the default, except on reading pages (data-read), which keep their own choice: the new colours open as a circle from the button */
const theme = $('#theme'), dark = (on) => { on ? (root.dataset.dark = 1) : delete root.dataset.dark; theme.setAttribute('aria-pressed', on); $('meta[name="theme-color"]').content = on ? '#0c1a2e' : '#0b2d56'; };
dark(!!root.dataset.dark);
theme.onclick = async () => { const on = !root.dataset.dark; store.set(root.dataset.read ? 'nach-dark-read' : 'nach-dark', on ? '1' : '0');
  if (!document.startViewTransition || root.dataset.still || matchMedia('(prefers-reduced-motion: reduce)').matches) return dark(on);
  const b = theme.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  try { await document.startViewTransition(() => dark(on)).ready; root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }); } catch {} };

/* reveal on scroll, as on the earlier sites: blocks rise into view one after another, and again whenever they come back */
if (root.classList.contains('rv-on')) { window.__rv = true; const RV = '.hero .say>*,.hero .framed,.alon,.title .wrap>*,.sh,.tiles>a,.latest,.grid>.card,.topics>div,.qs>li,.askbox,.today>*,.give .wrap>*,.lib>.find,.narrow>.find,.chips,.thirds>section,.halves>section,.about>*,.month,.zman,.written>details,.lesson>*,.narrow.prose>*,.cols>div';
  const show = new IntersectionObserver((es) => { let i = 0; for (const { target: el, isIntersecting } of es) { if (!isIntersecting || el.classList.contains('shown')) continue; const wait = Math.min(i++ * 80, 480); clearTimeout(el._rv); el.classList.remove('rv-done'); el.style.transitionDelay = wait + 'ms'; el.classList.add('shown'); el._rv = setTimeout(() => { el.classList.add('rv-done'); el.style.transitionDelay = ''; }, wait + 900); } }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  const hide = new IntersectionObserver((es) => { for (const { target: el, isIntersecting } of es) if (!isIntersecting && el.classList.contains('shown')) { clearTimeout(el._rv); el.classList.remove('rv-done', 'shown'); el.style.transitionDelay = ''; } });
  const watch = (r) => [...(r.matches(RV) ? [r] : []), ...$$(RV, r)].forEach((el) => { show.observe(el); hide.observe(el); });
  watch(document.body); new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && watch(n)))).observe($('main'), { childList: true, subtree: true }); }

/* forgiving Hebrew search: ignores quotes, vowels, final letters and doubled or missing vav and yod */
const norm = (s) => s.toLowerCase().replace(/[\u0591-\u05c7"'״׳`]/g, '').replace(/[ךםןףץ]/g, (c) => ({ ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' })[c]).replace(/[^a-z0-9א-ת]+/g, ' ').trim();
const thin = (w) => (w.length > 2 ? w[0] + w.slice(1).replace(/[וי]/g, '') : w);
const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++d > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } } return d + (a.length - i) + (b.length - j) <= 1; };
function match(text, q) {
  const words = norm(text).split(' '); let score = 0;
  for (const w of norm(q).split(' ')) { if (!w) continue; const t = thin(w); let s = 0;
    for (const x of words) { const v = x === w ? 4 : x.length > w.length && w.length > 1 && x.includes(w) ? 3 : t.length > 1 && (thin(x) === t || (t.length > 2 && thin(x).includes(t))) ? 2 : w.length > 3 && near(x, w) ? 1 : 0; if (v > s) s = v; }
    if (!s) return 0; score += s; }
  return score;
}
const he = (n) => n.toLocaleString('he-IL'), press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', b === on));

/* lessons library */
const lib = $('.lib');
if (lib) (async () => {
  const names = Object.fromEntries($$('.subjects>ul>li>a').map((a) => [a.pathname.split('/').at(-2), a.textContent])), P = new URLSearchParams(location.search), input = $('input', lib), grid = $('.grid', lib), more = $('[data-next]', lib), count = $('.count', lib), chips = $$('.chips button', lib), topic = lib.dataset.topic;
  let sub = P.get('sub') || '', shown = 24, res = []; input.value = P.get('q') || '';
  let all; try { all = await (await fetch(BASE + 'assets/lessons.json')).json(); } catch { more.hidden = true; return; }
  if (topic) all = all.filter((l) => l[3].some((s) => s.startsWith(topic + '/')));
  const card = ([id, t, len, subs]) => `<a class="card" href="${BASE}shiur/${id}/"><span class="th"><img loading="lazy" width="480" height="270" src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt=""><i>${len}</i></span><h2>${esc(t)}</h2><small>${names[topic || subs[0].split('/')[0]] || ''}</small></a>`;
  const draw = () => { grid.innerHTML = res.slice(0, shown).map(card).join(''); more.hidden = res.length <= shown; };
  const run = () => { const q = input.value.trim(); shown = 24; res = sub ? all.filter((l) => l[3].includes(topic + '/' + sub)) : all;
    if (q) res = res.map((l) => [match(l[1], q), l]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
    count.textContent = res.length ? `${he(res.length)} שיעורים${q ? '' : ', מהחדש לישן'}` : 'לא נמצאו שיעורים. נסו מילה אחרת או קצרה יותר.';
    const n = new URLSearchParams(); if (sub) n.set('sub', sub); if (q) n.set('q', q); history.replaceState(null, '', location.pathname + (n.size ? '?' + n : '')); draw(); };
  let t; input.oninput = () => { clearTimeout(t); t = setTimeout(run, 180); }; $('.find', lib).onsubmit = (e) => { e.preventDefault(); run(); };
  chips.forEach((b) => (b.onclick = () => { sub = b.dataset.sub; press(chips, b); run(); }));
  more.onclick = () => { const n = shown; shown += 24; draw(); [...grid.children].slice(0, n).forEach((c) => c.classList.add('shown', 'rv-done')); grid.children[n]?.focus({ preventScroll: true }); };
  const on = chips.find((b) => b.dataset.sub === sub); if (on) press(chips, on); else sub = '';
  if (sub || input.value) run(); else res = all;
})();

/* questions */
const qa = $('[data-qa]');
if (qa) { const items = $$('[data-t]', qa).map((el) => [el, $('b,summary', el).textContent + ' ' + ($$('p', el).map((p) => p.textContent).join(' '))]), chips = $$('.chips button', qa), input = $('input', qa); let sub = '';
  const run = () => { let n = 0; for (const [el, t] of items) { const ok = (!sub || el.dataset.t === sub) && (!input.value.trim() || match(t, input.value)); el.hidden = !ok; if (ok) n++; } $('.count', qa).textContent = n ? `${he(n)} שאלות` : 'לא נמצאה שאלה כזו. אפשר לשלוח שאלה.'; };
  input.oninput = run; $('.find', qa).onsubmit = (e) => e.preventDefault(); chips.forEach((b) => (b.onclick = () => { sub = b.dataset.sub; press(chips, b); run(); })); run(); }

/* lesson player: YouTube loads only after a press */
const pl = $('.player'); if (pl) $('button', pl).onclick = () => { pl.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${pl.dataset.yt}?autoplay=1&rel=0&hl=he" title="נגן השיעור" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; $('iframe', pl).focus(); };
const sh = $('[data-share]'); if (sh) sh.onclick = async () => { const d = { title: $('h1').textContent, url: location.href }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); sh.textContent = 'הקישור הועתק'; } } catch {} };

/* forms: sent to the rabbi's mail, never kept here */
const follow = (f) => { const s = $('[data-switch]', f); if (!s) return; $$('[data-when]', f).forEach((el) => { const opt = el.tagName === 'OPTION', on = el.dataset.when === s.value || (opt && !s.value); el.hidden = !on; if (opt) { el.disabled = !on; if (!on && el.selected) el.parentNode.value = ''; } else $('input,select,textarea', el).disabled = !on; }); };
$$('form[data-form]').forEach((f) => { follow(f); $('[data-switch]', f)?.addEventListener('change', () => follow(f)); });
$$('form[data-form]').forEach((f) => (f.onsubmit = async (e) => { e.preventDefault(); const say = $('.say', f), wrong = [...f.elements].filter((x) => x.name && x.name !== 'website' && !x.disabled && (!x.checkValidity() || !x.value.trim())); [...f.elements].forEach((x) => x.removeAttribute('aria-invalid'));
  if (wrong.length) { wrong.forEach((x) => x.setAttribute('aria-invalid', 'true')); wrong[0].focus(); say.textContent = 'חסר משהו: ' + wrong.map((x) => f.querySelector(`label[for="${x.id}"]`).firstChild.textContent.trim()).join(', '); return; }
  if (!f.dataset.to) { say.textContent = 'זו גרסת תצוגה. הטופס עוד לא מחובר למייל, ולכן לא נשלח דבר.'; return; }
  say.textContent = 'שולח...'; try { const r = await fetch(f.dataset.to, { method: 'POST', body: JSON.stringify({ form: f.dataset.form, ...Object.fromEntries(new FormData(f)) }) }); if (!r.ok || !(await r.json()).ok) throw 0; f.reset(); follow(f); say.textContent = 'הפנייה נשלחה. תודה!'; } catch { say.textContent = 'השליחה לא הצליחה. נסו שוב בעוד רגע.'; } }));

/* Hebrew dates, calendar and times of the day */
const HP = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }), HM = new Intl.DateTimeFormat('he-u-ca-hebrew', { month: 'long' });
const hp = (d) => { const o = Object.fromEntries(HP.formatToParts(d).map((p) => [p.type, p.value])); return { d: +o.day, y: +(o.year || o.relatedYear) }; };
const gem = (n) => { let s = ''; for (const [v, c] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']]) while (n >= v) { if (n === 15) { s += 'טו'; n = 0; break; } if (n === 16) { s += 'טז'; n = 0; break; } s += c; n -= v; } return s; };
const quote = (s) => (s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳'), add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; }, iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const year = (d) => quote(gem(hp(d).y % 1000)), hdate = (d) => `${quote(gem(hp(d).d))} ב${HM.format(d)} ${year(d)}`, WD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const noon = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; }, cache = {}, json = (url) => (cache[url] ??= fetch(url).then((r) => { if (!r.ok) throw 0; return r.json(); }).catch((e) => { delete cache[url]; throw e; }));
const cities = $$('[data-city]'), place = () => CITIES.find((c) => c[0] === city), spot = () => place().slice(2, 4); let city = store.get('nach-city') || 'jerusalem', day = noon();
function zman(el, short) { if (el) el.innerHTML = zmanim(day, spot()).filter((r) => !short || r.main).map((r) => `<div><dt>${r.n}</dt><dd>${r.t}</dd></div>`).join(''); }
const times = () => { zman($('[data-zman-short]'), true); zman($('[data-zman]')); const z = $('[data-zday]'); if (z) z.textContent = iso(day) === iso(noon()) ? 'זמני היום' : `זמנים ל${hdate(day)}`; };
if (cities.length) { if (!place()) city = 'jerusalem'; cities.forEach((c) => { c.value = city; c.onchange = () => { city = c.value; store.set('nach-city', city); times(); month?.(); }; }); }
let month; const h = $('[data-hdate]'); if (h) h.textContent = `יום ${WD[day.getDay()]}, ${hdate(day)}`.replace('יום שבת', 'שבת');
const cal = $('[data-cal]');
if (cal) { let first = add(day, 1 - hp(day).d); const days = $('.days', cal);
  month = async () => { const list = []; for (let d = first; !list.length || hp(d).d !== 1; d = add(d, 1)) list.push(d); const end = list.at(-1), mine = first;
    $('.month h2', cal).textContent = `${HM.format(first)} ${year(first)}`;
    const draw = (ev) => { days.innerHTML = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת'].map((w) => `<div class="dn">${w}</div>`).join('') + '<div></div>'.repeat(first.getDay()) + list.map((d) => `<button type="button" data-d="${iso(d)}" aria-pressed="${iso(d) === iso(day)}" class="${d.getDay() === 6 ? 'sat ' : ''}${iso(d) === iso(noon()) ? 'now' : ''}" aria-label="${esc(hdate(d))}, ${d.getDate()}.${d.getMonth() + 1}${ev[iso(d)] ? ', ' + esc(ev[iso(d)].join(', ')) : ''}"><b>${quote(gem(hp(d).d)).replace(/[״׳]/, '')}<i>${d.getDate()}.${d.getMonth() + 1}</i></b>${(ev[iso(d)] || []).map((t) => `<small>${esc(t)}</small>`).join('')}</button>`).join('') + '<div></div>'.repeat(6 - end.getDay()); };
    draw({}); try { const j = await json(`https://www.hebcal.com/hebcal?v=1&cfg=json&maj=on&min=on&nx=on&ss=on&mf=on&s=on&c=on&M=on&i=on&lg=he-x-NoNikud&geonameid=281184&start=${iso(first)}&end=${iso(end)}`), ev = {}; if (mine !== first) return; for (const x of j.items) if (x.category !== 'mevarchim') { const k = x.date.slice(0, 10), d = new Date(k + 'T12:00'), late = x.category === 'havdalah' || (x.category === 'candles' && x.date.slice(11, 16) > hhmm(sun(d, [31.77, 35.23], SUN.day)[1])); (ev[k] ??= []).push(x.category === 'candles' ? `נרות ${late ? shabbatOut(d, spot()) : candles(d, spot(), place()[4])}` : x.category === 'havdalah' ? `צאת ${shabbatOut(d, spot())}` : x.title); } draw(ev); } catch {} };
  $$('[data-m]', cal).forEach((b) => (b.onclick = () => { first = +b.dataset.m > 0 ? (() => { let d = add(first, 29); while (hp(d).d !== 1) d = add(d, 1); return d; })() : (() => { const d = add(first, -1); return add(d, 1 - hp(d).d); })(); month(); }));
  days.onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; day = new Date(b.dataset.d + 'T12:00'); press($$('[data-d]', days), b); times(); }; month(); }
if (cities.length) times();
})();
