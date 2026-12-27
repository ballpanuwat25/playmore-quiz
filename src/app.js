const app = document.querySelector('#app');
const gallery = document.querySelector('#gallery'), photo = document.querySelector('#photo');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const online = location.protocol.startsWith('http');
const icon = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>',
  roll: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#FF5F98"/><path d="M20 20c0-3 5-3 5 1 0 6-11 6-11-2 0-10 17-10 17 2 0 13-23 13-23-2" fill="none" stroke="#FFD0E0" stroke-width="3" stroke-linecap="round"/></svg>',
};

let picks = [], timer;
const memory = {
  save() { try { sessionStorage.picks = JSON.stringify(picks); } catch {} },
  load() {
    try {
      const saved = JSON.parse(sessionStorage.picks || '[]');
      return Array.isArray(saved) && saved.length <= QUESTIONS.length && saved.every(n => [0, 1, 2, 3, 4].includes(n)) ? saved : [];
    } catch { return []; }
  },
};

function paint(color) {
  document.documentElement.style.setProperty('--bg', color);
  document.querySelector('meta[name=theme-color]').content = color;
}
function show(className, html, color) {
  clearInterval(timer); clearTimeout(timer);
  paint(color);
  app.innerHTML = `<section class="screen ${className}">${html}</section>`;
  scrollTo(0, 0);
  const title = app.querySelector('h1, h2');
  if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
}
const on = (selector, fn) => app.querySelectorAll(selector).forEach((el, i) => el.addEventListener('click', e => fn(e, i)));
const top_ = '<header class="top"><img class="logo" src="' + ART.logo + '" alt="Playmore"><button class="link" data-gallery>ดูครบ 12 ตัว</button></header>';

function home() {
  picks = []; memory.save();
  const order = TYPES.map((_, i) => (i * 5) % TYPES.length);
  let n = 0;
  show('home', `${top_}
    <h1><span>คุณเป็น</span><span>ขนมอะไร</span><small>ใน Playmore?</small></h1>
    <button class="hero" aria-label="เปลี่ยนตัวละคร"><img alt=""></button>
    <div class="hill"><button class="btn" data-start>เริ่มเลย</button><p>9 ข้อ เล่นแป๊บเดียวรู้ผล</p></div>`, TYPES[0].bg);
  const hero = app.querySelector('.hero');
  const next = () => {
    const t = TYPES[order[n++ % order.length]];
    paint(t.bg);
    hero.innerHTML = `<img class="bounce" src="${ART[t.id]}" alt="">`;
  };
  const play = () => { clearInterval(timer); timer = setInterval(() => document.hidden || next(), calm ? 4000 : 1300); };
  next(); play();
  on('.hero', () => { next(); play(); });
  on('[data-start]', ask);
  on('[data-gallery]', openGallery);
}

function ask() {
  const n = picks.length, { q, a, who } = QUESTIONS[n];
  const before = Math.max(0, n - 1) / (QUESTIONS.length - 1), now = n / (QUESTIONS.length - 1);
  show('ask', `<header class="top"><button class="round" aria-label="ย้อนกลับ" data-back>${icon.back}</button>
      <div class="tape" style="--p:${before}" aria-hidden="true"><i></i>${icon.roll}</div>
      <span class="count" aria-label="ข้อ ${n + 1} จาก ${QUESTIONS.length}">${n + 1}/${QUESTIONS.length}</span></header>
    <h2 class="in">${q}</h2>
    <div class="peek"><img class="bounce" src="${ART[who]}" alt=""></div>
    <div class="hill"><div class="answers">${a.map(([text], i) => `<button class="in" style="animation-delay:${60 + i * 45}ms">${text}</button>`).join('')}</div></div>`, byId(who).bg);
  const tape = app.querySelector('.tape');
  tape.offsetWidth;
  tape.style.setProperty('--p', now);
  on('[data-back]', () => { if (!n) return home(); picks.pop(); memory.save(); ask(); });
  let done = false;
  on('.answers button', (e, i) => {
    if (done) return;
    done = true;
    e.currentTarget.classList.add('on');
    picks.push(i); memory.save();
    timer = setTimeout(() => picks.length < QUESTIONS.length ? ask() : shake(), 260);
  });
}

function shake() {
  if (calm) return result();
  show('shake', `<img src="${ART.bottle}" alt=""><p role="status">กำลังเขย่าขวดหาตัวคุณ…</p>`, '#FF9CC2');
  timer = setTimeout(() => { result(); confetti(); }, 1700);
}

function result() {
  const [first, second] = rank(picks);
  reveal(byId(first), byId(second));
}

// second is only known for your own result, not for a shared link or a tap in the gallery
function reveal(t, second) {
  const buddy = byId(t.buddy), clash = byId(t.clash);
  const pal = (label, x) => `<button data-see="${x.id}" style="background:${x.bg}"><small>${label}</small><img src="${ART[x.id]}" alt="">${x.name}</button>`;
  show('result', `${top_}
    <div class="stage"><p class="kick">${second ? 'คุณคือ' : 'ทำความรู้จัก'}</p><h1>${t.name}</h1><p class="tag">${t.tag}</p>
      <img class="body bounce" src="${ART[t.id]}" alt="${t.name}"></div>
    <div class="hill"><div class="sheet">
      <p>${t.text}</p>
      ${second ? `<div class="also"><img src="${ART[second.id]}" alt=""><p>ในตัวคุณยังมี<b>${second.hint}</b>ปนอยู่ด้วย</p></div>
        <div class="do"><button class="btn wide" data-share>ส่งให้เพื่อนทาย</button><button class="btn light wide" data-save>เก็บรูปลงสตอรี่</button><p class="say" role="status"></p></div>` : ''}
      <section><h3>ส่วนผสมหลัก</h3><div class="mix" style="--hot:${t.hot}">${t.mix.map(([k, v]) => `<div>${k}<b>${v}%</b><span style="--v:${v}%"></span></div>`).join('')}</div></section>
      <section class="notes"><div><h3>ของดีที่คุณมี</h3><p>${t.good}</p></div><div><h3>ขอเตือนด้วยความรัก</h3><p>${t.care}</p></div></section>
      <section class="pals">${pal('คู่ซี้', buddy)}${pal('คู่กัด', clash)}</section>
      <button class="btn" data-start>${second ? 'เล่นใหม่อีกรอบ' : 'แล้วคุณล่ะ เป็นตัวไหน'}</button>
    </div></div>`, t.bg);
  on('[data-gallery]', openGallery);
  on('[data-see]', e => reveal(byId(e.currentTarget.dataset.see)));
  on('[data-start]', () => { if (location.hash) history.replaceState(null, '', location.href.split('#')[0]); second ? home() : (picks = [], memory.save(), ask()); });
  if (!second) return;
  const say = text => { app.querySelector('.say').textContent = text; };
  // drawn ahead of the tap: iOS only allows share() while the tap is still fresh
  let blob = null;
  const ready = card(t).then(b => blob = b, () => null);
  on('[data-save]', async () => { await ready; blob ? openPhoto(t, blob) : say('ทำรูปไม่สำเร็จ ลองแคปหน้าจอแทนได้เลย'); });
  on('[data-share]', async () => {
    const text = `เราเป็น${t.name} “${t.tag}” แล้วคุณล่ะ เป็นขนมอะไรใน Playmore?`;
    const url = online ? location.origin + location.pathname + '#' + t.id : '';
    const files = blob ? [new File([blob], `playmore-${t.id}.png`, { type: 'image/png' })] : [];
    const message = url ? `${text} ${url}` : text;
    try {
      if (navigator.share) return await navigator.share(files.length && navigator.canShare?.({ files }) ? { files, text: message } : { text: message });
      await navigator.clipboard.writeText(message);
      say('คัดลอกข้อความแล้ว วางในแชตได้เลย');
    } catch (e) { if (e.name !== 'AbortError') say(message); }
  });
}

function confetti() {
  const colors = ['#FF5F98', '#FCDA1E', '#5DBB22', '#22B2F2', '#8A3DB8', '#F22623', '#fff'];
  for (let i = 0; i < 28; i++) {
    const bit = document.createElement('i'), angle = i / 28 * 6.283, far = 140 + (i * 67) % 230;
    bit.className = 'bit';
    bit.style.cssText = `background:${colors[i % 7]};--x:${Math.cos(angle) * far}px;--y:${Math.sin(angle) * far + 60}px;--r:${i * 53}deg;animation-delay:${i % 4 * 30}ms`;
    bit.onanimationend = () => bit.remove();
    document.body.append(bit);
  }
}

function openGallery() {
  gallery.innerHTML = `<div class="bar"><h2 id="gallery-title">แก๊งขนม 12 ตัว</h2><button class="round" aria-label="ปิด" data-close>${icon.close}</button></div>
    <div class="grid">${TYPES.map(t => `<button data-id="${t.id}" style="background:${t.bg}"><img src="${ART[t.id]}" alt="">${t.name}</button>`).join('')}</div>`;
  gallery.showModal();
}
gallery.addEventListener('click', e => {
  const id = e.target.closest('[data-id]')?.dataset.id;
  if (id) { gallery.close(); reveal(byId(id)); }
});
for (const box of [gallery, photo]) box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) box.close(); });

// in-app browsers (LINE, Instagram) block downloads, so the picture is also there to long-press
function openPhoto(t, blob) {
  const url = URL.createObjectURL(blob);
  photo.innerHTML = `<div class="bar"><h2 id="photo-title">รูปของคุณ</h2><button class="round" aria-label="ปิด" data-close>${icon.close}</button></div>
    <img class="shot" src="${url}" alt="การ์ดผลลัพธ์ ${t.name}"><p>กดค้างที่รูปเพื่อบันทึก หรือกดปุ่มด้านล่าง</p><a class="btn" href="${url}" download="playmore-${t.id}.png">บันทึกลงเครื่อง</a>`;
  photo.onclose = () => URL.revokeObjectURL(url);
  photo.showModal();
}

async function card(t) {
  const load = async src => { const img = new Image(); img.src = src; await img.decode(); return img; };
  const buddy = byId(t.buddy), clash = byId(t.clash);
  const [body, logo, buddyArt, clashArt] = await Promise.all([ART[t.id], ART.logo, ART[buddy.id], ART[clash.id]].map(load));
  await Promise.all([document.fonts.load('600 80px Mitr', 'ก'), document.fonts.load('400 40px Mitr', 'ก'), document.fonts.load('600 40px Baloo', 'P')]);
  const canvas = document.createElement('canvas'), W = canvas.width = 1080, H = canvas.height = 1920, c = canvas.getContext('2d');
  const font = (weight, size) => { c.font = `${weight} ${size}px Mitr, Baloo, sans-serif`; };
  // measured by hand: iPhone Safari ignored textAlign = 'center' here and ran every line off the right edge
  const center = (text, x, y) => c.fillText(text, x - c.measureText(text).width / 2, y);
  const fit = (text, x, y, weight, size, max) => { do font(weight, size); while (c.measureText(text).width > max && (size -= 2) > 24); center(text, x, y); };
  const ink = '#1D1A1C', L = 80, R = W - 80, LINE = 50;
  const box = (color, x, y, w, h, r) => { c.fillStyle = color; c.beginPath(); (c.roundRect || c.rect).call(c, x, y, w, h, r); c.fill(); c.fillStyle = ink; };
  const lines = text => {
    font(400, 36);
    const parts = window.Intl?.Segmenter ? Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(text), s => s.segment) : text.split(/(?= )/);
    // a space or ๆ stays with the word before it, so no line starts with one
    const words = parts.reduce((all, p) => { if (all.length && /^[\sๆ”]+$/.test(p)) all[all.length - 1] += p; else all.push(p); return all; }, []);
    const wrap = max => words.reduce((out, w) => {
      if (c.measureText((out.at(-1) + w).trim()).width > max) out.push('');
      out[out.length - 1] += w;
      return out;
    }, ['']);
    let max = R - L, best = wrap(max);
    // pull the column in a little when the last line would hold only a word or two
    for (let m = max; m > max - 200 && c.measureText(best.at(-1)).width < max * 0.3; m -= 10) if (wrap(m).length === best.length) best = wrap(m);
    return best.map(line => line.trim());
  };
  const notes = [['ของดีที่คุณมี', lines(t.good)], ['ขอเตือนด้วยความรัก', lines(t.care)]];

  // laid out from the bottom up: the character takes whatever height the texts leave
  const palsY = 1626, notesY = palsY - 14 - notes.reduce((h, [, l]) => h + 80 + l.length * LINE, 0), mixY = notesY - 246, hill = mixY - 46;
  c.fillStyle = t.bg; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(W / 2, hill + 520, 1250, 520, 0, 0, 7); c.fill(); c.fillRect(0, hill + 400, W, H);
  c.fillStyle = ink;
  // the top stays empty: Instagram and Facebook lay their own buttons there
  c.drawImage(logo, W / 2 - 115, 180, 230, 230 * 1070 / 2580);
  fit('ฉันเป็น', W / 2, 326, 400, 42, 900);
  fit(t.name, W / 2, 440, 600, 100, 940);
  fit(t.tag, W / 2, 508, 600, 46, 940);
  const size = hill + 34 - 516;
  c.drawImage(body, W / 2 - size / 2, 516, size, size);

  font(600, 42); c.fillText('ส่วนผสมหลัก', L, mixY + 40);
  t.mix.forEach(([label, value], i) => {
    const y = mixY + 98 + i * 54, x = 500, w = R - 110 - x;
    font(400, 36); c.fillText(label, L, y);
    c.globalAlpha = 0.36; box(t.bg, x, y - 25, w, 26, 13); c.globalAlpha = 1;
    box(t.hot, x, y - 25, Math.max(26, w * value / 100), 26, 13);
    font(600, 36); c.fillText(value + '%', R - c.measureText(value + '%').width, y);
  });
  notes.reduce((y, [title, text]) => {
    font(600, 42); c.fillText(title, L, y + 40);
    font(400, 36); text.forEach((line, i) => c.fillText(line, L, y + 92 + i * LINE));
    return y + 80 + text.length * LINE;
  }, notesY);
  [['คู่ซี้', buddy, buddyArt], ['คู่กัด', clash, clashArt]].forEach(([label, pal, art], i) => {
    const x = L + i * 470, left = x + 158, room = 450 - 158 - 18;
    box(pal.bg, x, palsY, 450, 150, 44);
    c.drawImage(art, x + 14, palsY + 9, 132, 132);
    font(400, 34); c.fillText(label, left, palsY + 62);
    let px = 40; do font(600, px); while (c.measureText(pal.name).width > room && (px -= 1) > 24);
    c.fillText(pal.name, left, palsY + 112);
  });
  fit('แล้วคุณล่ะ เป็นขนมอะไร?', W / 2, 1846, 600, 46, 900);
  return new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(), 'image/png'));
}

const shared = byId(location.hash.slice(1));
picks = memory.load();
if (shared) reveal(shared);
else if (picks.length === QUESTIONS.length) result();
else if (picks.length) ask();
else home();
