import { sb, state, loadSettings, setting } from './db.js?v=1796916001';
import { esc, icon, reveal, go, fmtDay, fmtTime, dow, dnum, dmon, money, themeOn, toggleTheme } from './ui.js?v=1796916001';

const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")";

export async function landing() {
  await loadSettings();
  const [slots, coaches, packs] = await Promise.all([
    sb.from('public_slots').select('*').order('starts_at').limit(6).then((r) => r.data || []),
    sb.from('public_coaches').select('*').limit(8).then((r) => r.data || []),
    sb.from('packages').select('*').eq('active', true).order('sort').then((r) => r.data || []),
  ]);

  const ig = setting('instagram', 'https://www.instagram.com/vamos_padel_academy/');
  const wa = setting('whatsapp');
  const ph = setting('academy_phone');
  const loc = setting('location', 'Sheikh Zayed, Egypt');
  const logged = !!state.session;

  const paintCta = () => {
    const slot = root.querySelector('#navcta');
    const tbtn = root.querySelector('#ltheme');
    if (tbtn) tbtn.onclick = () => { const light = toggleTheme(); tbtn.innerHTML = icon(light ? 'moon' : 'sun', 17); };
    if (!slot) return;
    slot.innerHTML = state.session
      ? `<a class="btn sm lime" href="#${state.me?.role === 'player' ? '/app' : '/staff'}">My account</a>`
      : `<a class="btn sm ghost hidesm" href="#/login">Sign in</a><a class="btn sm lime" href="#/signup">Book a session</a>`;
  };
  window.__vamosPaintCta = paintCta;

  const root = document.createElement('div');
  root.className = 'land';
  root.innerHTML = `
  <nav class="land-nav" id="lnav">
    <a href="#/" class="row" style="gap:9px"><img src="img/logo.png" alt="Vamos"><span class="disp brandtxt" style="font-size:17px;letter-spacing:.02em">PADEL ACADEMY</span></a>
    <div class="links">
      <a href="#academy">Academy</a><a href="#programs">Programs</a><a href="#coaches">Coaches</a>
      <a href="#schedule">Schedule</a><a href="#pricing">Pricing</a>
    </div>
    <div class="row" style="gap:8px">
      <button class="iconbtn" id="ltheme" aria-label="Light or dark" title="Light or dark">${icon(themeOn() ? 'moon' : 'sun', 17)}</button>
      <span class="row" style="gap:8px" id="navcta"></span>
    </div>
  </nav>

  <header class="hero">
    <div class="hero-bg"><img src="${themeOn() ? 'img/hero-light.jpg' : 'img/p2.jpg'}" alt="Vamos padel court at dusk" id="heroimg"></div>
    <div style="position:absolute;inset:0;z-index:1;background-image:${GRAIN};opacity:.07;pointer-events:none"></div>
    <div class="courtlines"><svg viewBox="0 0 620 420" aria-hidden="true">
      <path d="M165 40 H455 L580 390 H40 Z"/><path d="M300 40 V390"/><path d="M104 218 H496"/>
      <path d="M76 300 H524"/><path d="M300 218 V300"/></svg></div>
    <div class="ball"></div>
    <div class="wrap hero-inner">
      <span class="kicker">${esc(loc)} &nbsp;·&nbsp; Padel Academy</span>
      <h1 class="mega"><span class="l1">WE TRAIN</span><span class="l2">MORE THAN</span><span class="l3">YOUR SWING</span></h1>
      <p class="hero-sub">Coaching built around your level. Private sessions, group training and match play with coaches who watch every point, then tell you exactly what to fix.</p>
      <div class="hero-cta">
        <a class="btn lime" href="#/signup" style="padding:15px 26px;font-size:15px">Book a session ${icon('right', 17)}</a>
        <a class="btn ghost" href="#schedule" style="padding:15px 24px;font-size:15px">See the schedule</a>
      </div>
      <div class="hero-stats">
        <div><b>ALL</b><span>Levels welcome</span></div>
        <div><b>1:1 / 1:4</b><span>Private &amp; group</span></div>
        <div><b>SZ</b><span>${esc(loc)}</span></div>
      </div>
    </div>
  </header>

  <div class="marquee"><div class="track">
    ${Array(2).fill('<span>TRAIN SMARTER</span><span>✦</span><span>PLAY STRONGER</span><span>✦</span><span>CAME FOR PADEL. STAYED FOR THE PEOPLE</span><span>✦</span><span>SPEED · AGILITY · ENDURANCE</span><span>✦</span>').join('')}
  </div></div>

  <section class="sec" id="academy">
    <div class="wrap">
      <div class="sec-head reveal">
        <span class="kicker">The academy</span>
        <h2 class="big">MORE THAN A COACH.<br><span class="lime">A SYSTEM.</span></h2>
        <p>Anyone can feed you balls for an hour. We build players: assess where you are, train the thing that is actually holding you back, then track it until it is not.</p>
      </div>
      <div class="pillars">
        <div class="pillar reveal"><span class="n">01</span><h3>Assess</h3><p>Every player starts with a level check. You get placed in the group that fits you, not the one with a free spot.</p></div>
        <div class="pillar reveal" style="transition-delay:.08s"><span class="n">02</span><h3>Train</h3><p>Sessions built around movement, positioning and shot selection. Drills that show up in your matches, not just in the drill.</p></div>
        <div class="pillar reveal" style="transition-delay:.16s"><span class="n">03</span><h3>Track</h3><p>After every session your coach writes what happened and what to work on next. It lands in your account, not in a notebook.</p></div>
      </div>
    </div>
  </section>

  <section class="sec" id="programs" style="padding-top:0">
    <div class="wrap">
      <div class="sec-head reveal">
        <span class="kicker">Programs</span>
        <h2 class="big">PICK YOUR <span class="lime">FORMAT.</span></h2>
      </div>
      <div class="programs">
        <a class="progcard reveal" href="#/signup">
          <img src="img/f2c.jpg" alt="Group training">
          <div class="veil"></div>
          <div class="body"><span class="tag">Most popular</span><h3>Group training</h3>
          <p>Squads of four, matched by level. Fast drills, live points, and a coach who stops play the moment something needs fixing.</p></div>
        </a>
        <div class="progstack">
          <a class="progcard reveal" href="#/signup" style="transition-delay:.08s">
            <img src="img/p1.jpg" alt="Private coaching">
            <div class="veil"></div>
            <div class="body"><span class="tag">1 on 1</span><h3>Private coaching</h3>
            <p>Your weaknesses, your pace. The fastest way to fix one specific shot.</p></div>
          </a>
          <a class="progcard reveal" href="#/signup" style="transition-delay:.16s">
            <img src="img/f6.jpg" alt="Match play">
            <div class="veil"></div>
            <div class="body"><span class="tag">Pressure</span><h3>Match play &amp; clinics</h3>
            <p>Structured points and themed clinics. Put the training under real pressure.</p></div>
          </a>
        </div>
      </div>
    </div>
  </section>

  <section class="sec" style="padding-top:0">
    <div class="wrap feature">
      <div class="reveal">
        <span class="kicker">The app</span>
        <h2 class="big" style="margin-top:14px">YOUR ACADEMY,<br><span class="lime">IN YOUR POCKET.</span></h2>
        <p class="muted" style="max-width:480px;line-height:1.6;margin-top:16px">Book, pay and track everything from your phone. No group chats, no screenshots of transfers, no guessing how many sessions you have left.</p>
        <div class="flist">
          <div class="fitem"><span class="ico">${icon('calendar', 19)}</span><div><b>Book and cancel in two taps</b><span>See live free slots and grab one before it fills.</span></div></div>
          <div class="fitem"><span class="ico">${icon('money', 19)}</span><div><b>Pay with InstaPay, inside the app</b><span>Send, report it, and watch your balance update.</span></div></div>
          <div class="fitem"><span class="ico">${icon('chart', 19)}</span><div><b>Your coach's evaluation after every session</b><span>Rating, what happened, and what to focus on next.</span></div></div>
          <div class="fitem"><span class="ico">${icon('bell', 19)}</span><div><b>Notifications that actually arrive</b><span>Booking confirmed, session in an hour, payment received.</span></div></div>
        </div>
      </div>
      <div class="reveal" style="transition-delay:.1s">
        <div class="phone">
          <div class="notch"></div>
          <div class="screen">
            <div class="ps-head"><img src="img/logo.png" alt=""><span style="color:var(--dim);font-size:11px">9:41</span></div>
            <div class="ps-card" style="border-color:rgba(88,168,200,.25)">
              <div class="row between"><span class="ps-pill">NEXT SESSION</span><span style="color:var(--dim2);font-size:10px">Tue 7:00 PM</span></div>
              <div class="t" style="margin-top:8px">Group · Level 2</div>
              <div class="s">Court 3 · Coach Omar</div>
              <div class="row" style="gap:6px;margin-top:10px"><span class="ps-pill" style="background:rgba(94,170,202,.16);color:#a8dcf2">CONFIRMED</span></div>
            </div>
            <div class="row" style="gap:8px;margin-bottom:10px">
              <div class="ps-card grow" style="margin:0"><div style="font-size:10px;color:var(--dim2);text-transform:uppercase;letter-spacing:.12em">Sessions left</div><div class="t" style="font-size:26px">6</div></div>
              <div class="ps-card grow" style="margin:0"><div style="font-size:10px;color:var(--dim2);text-transform:uppercase;letter-spacing:.12em">Balance</div><div class="t" style="font-size:26px">0<span style="font-size:12px;color:var(--dim);font-style:normal;font-family:Inter"> EGP</span></div></div>
            </div>
            <div class="ps-card"><div class="t" style="font-size:16px">Coach evaluation</div><div class="s" style="line-height:1.5;margin-top:6px">Backhand return is landing short. Focus next: split step before the return.</div>
            <div class="row" style="gap:3px;margin-top:8px;color:#58a8c8">${icon('star', 12).repeat(5)}<span style="color:var(--dim);font-size:10px;margin-left:4px">8/10</span></div></div>
            <div class="ps-card" style="display:flex;align-items:center;gap:10px"><span style="width:28px;height:28px;border-radius:9px;background:rgba(88,168,200,.14);color:#58a8c8;display:grid;place-items:center">${icon('calendar', 14)}</span><div class="grow"><div style="font-size:11.5px;font-weight:600">Thu 7:00 PM · Group</div><div style="font-size:10px;color:var(--dim2)">3 spots left</div></div><span class="ps-pill">BOOK</span></div>
            <div class="ps-nav"><div class="on">${icon('home', 14)}<span>Home</span></div><div>${icon('calendar', 14)}<span>Slots</span></div><div>${icon('money', 14)}<span>Pay</span></div><div>${icon('user', 14)}<span>Profile</span></div></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="sec" id="coaches" style="padding-top:0">
    <div class="wrap">
      <div class="sec-head reveal">
        <span class="kicker">Coaches</span>
        <h2 class="big">MEET THE <span class="lime">COACHES.</span></h2>
        <p>Choose your coach. Level up your game.</p>
      </div>
      <div id="coachbox"></div>
    </div>
  </section>

  <section class="sec" id="schedule" style="padding-top:0">
    <div class="wrap">
      <div class="between reveal" style="align-items:flex-end;margin-bottom:26px;flex-wrap:wrap;gap:16px">
        <div><span class="kicker">Schedule</span><h2 class="big" style="margin-top:14px">THIS WEEK<br><span class="lime">ON COURT.</span></h2></div>
        <a class="btn ghost" href="#/signup">See all slots ${icon('right', 16)}</a>
      </div>
      <div id="slotbox"></div>
    </div>
  </section>

  <section class="sec" style="padding-top:0">
    <div class="wrap">
      <div class="sec-head reveal"><span class="kicker">On court</span><h2 class="big">FROM THE <span class="lime">ACADEMY.</span></h2></div>
      <div class="gallery reveal">
        ${['f1', 'f3', 'f4', 'f5', 'f2', 'f6'].map((n, i) => `<a href="${esc(ig)}" target="_blank" rel="noopener"><img src="img/${n}.jpg" alt="Vamos padel academy" loading="lazy"></a>`).join('')}
      </div>
    </div>
  </section>

  <section class="sec" id="pricing" style="padding-top:0">
    <div class="wrap">
      <div class="sec-head reveal"><span class="kicker">Pricing</span><h2 class="big">SIMPLE <span class="lime">PACKAGES.</span></h2>
      <p>Buy a block of sessions, use them when you play. No expiry games, no hidden fees.</p></div>
      <div id="pricebox"></div>
    </div>
  </section>

  <section class="sec" style="padding-top:0">
    <div class="wrap">
      <div class="cta reveal">
        <span class="kicker" style="justify-content:center">Ready?</span>
        <h2 class="big" style="margin-top:16px">GET ON <span class="lime">COURT.</span></h2>
        <p>Create your account, pick a slot and show up. Your coach takes it from there.</p>
        <div class="row" style="justify-content:center;gap:10px;flex-wrap:wrap">
          <a class="btn lime" href="#/signup" style="padding:15px 28px;font-size:15px">Create your account</a>
          <a class="btn ghost" href="${esc(ig)}" target="_blank" rel="noopener" style="padding:15px 24px;font-size:15px">${icon('instagram', 17)} Instagram</a>
        </div>
      </div>
    </div>
  </section>

  <footer>
    <div class="wrap">
      <div class="fgrid">
        <div>
          <img src="img/logo.png" alt="Vamos Padel Academy">
          <p style="max-width:300px;line-height:1.6;margin:0 0 14px">Padel coaching in ${esc(loc)}. Private and group training for all levels.</p>
          <div class="row" style="gap:10px">
            <a class="iconbtn" href="${esc(ig)}" target="_blank" rel="noopener" aria-label="Instagram">${icon('instagram', 18)}</a>
            ${wa ? `<a class="iconbtn" href="https://wa.me/${esc(wa.replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('whatsapp', 18)}</a>` : ''}
            ${ph ? `<a class="iconbtn" href="tel:${esc(ph)}" aria-label="Call">${icon('phone', 18)}</a>` : ''}
          </div>
        </div>
        <div>
          <h4>Academy</h4>
          <div class="col" style="gap:8px">
            <a href="#academy">About</a><a href="#programs">Programs</a><a href="#coaches">Coaches</a>
            <a href="#schedule">Schedule</a><a href="#pricing">Pricing</a>
          </div>
        </div>
        <div>
          <h4>Account</h4>
          <div class="col" style="gap:8px">
            <a href="#/login">Sign in</a><a href="#/signup">Create account</a>
            ${ph ? `<a href="tel:${esc(ph)}">${esc(ph)}</a>` : ''}
            <span class="row" style="gap:6px;color:var(--dim2)">${icon('pin', 14)} ${esc(loc)}</span>
          </div>
        </div>
      </div>
      <div class="between" style="margin-top:34px;padding-top:20px;border-top:1px solid var(--line);color:var(--dim2);font-size:12px;flex-wrap:wrap;gap:8px">
        <span>© ${new Date().getFullYear()} Vamos Padel Academy. All rights reserved.</span>
        <span>Train smarter. Play stronger.</span>
      </div>
      <a class="credit" href="https://wa.me/201033110143" target="_blank" rel="noopener">Developed by Yassin Bassem</a>
    </div>
  </footer>`;
  paintCta();

  // ---- coaches
  const cb = root.querySelector('#coachbox');
  if (coaches.length) {
    const filler = coaches.length < 4 ? `<a class="coach" href="${esc(ig)}" target="_blank" rel="noopener" style="display:flex;flex-direction:column;justify-content:center;border-style:dashed;border-color:rgba(255,255,255,.18)">
        <span style="color:var(--accent);margin-bottom:12px">${icon('instagram', 22)}</span>
        <h3 style="margin:0 0 4px">The whole team</h3>
        <p style="margin:0">More coaches on court every week. See who is teaching on Instagram.</p></a>` : '';
    cb.innerHTML = `<div class="coaches">${coaches.map((c) => `
      <div class="coach">
        <div class="av">${c.avatar_url ? `<img src="${esc(c.avatar_url)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : esc((c.full_name || '?').trim()[0] || '?')}</div>
        <h3>${esc(c.full_name)}</h3>
        ${c.specialization ? `<span class="tiny muted" style="display:block;margin:2px 0 0">${esc(c.specialization)}</span>` : ''}
        ${c.level ? `<span class="badge b" style="margin-top:8px">${esc(c.level)}</span>` : ''}
        <p>${esc(c.bio || 'Padel coach at Vamos Academy.')}</p>
      </div>`).join('')}${filler}</div>`;
  } else {
    cb.innerHTML = `<div class="card" style="display:grid;grid-template-columns:1fr 1fr;gap:0;padding:0;overflow:hidden">
      <div style="position:relative;min-height:260px"><img src="img/f3.jpg" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,13,18,.1),rgba(10,13,18,.85))"></div></div>
      <div style="padding:32px">
        <h3 class="disp" style="font-size:32px;margin:0 0 10px">Choose your coach</h3>
        <p class="muted" style="line-height:1.6;font-size:14.5px;margin:0 0 18px">Our coaches are on the court every day, not behind a desk. See who is teaching this week on Instagram, or ask us who fits your level.</p>
        <a class="btn ghost" href="${esc(ig)}" target="_blank" rel="noopener">${icon('instagram', 16)} See the team</a>
      </div></div>`;
  }

  // ---- slots
  const sbx = root.querySelector('#slotbox');
  if (slots.length) {
    sbx.innerHTML = `<div class="slots">${slots.map((s) => `
      <div class="slot">
        <div class="between"><span class="d">${dow(s.starts_at)} ${dnum(s.starts_at)} ${dmon(s.starts_at)}</span>
        <span class="badge ${s.spots_left > 0 ? 'g' : 'r'}">${s.spots_left > 0 ? s.spots_left + ' left' : 'Full'}</span></div>
        <div class="h">${fmtTime(s.starts_at)}</div>
        <div class="m">${esc(s.title)}${s.coach_name ? ' · ' + esc(s.coach_name) : ''}</div>
        <div class="row between" style="margin-top:14px">
          <span class="tiny muted" style="text-transform:capitalize">${esc(s.kind)}${s.level ? ' · ' + esc(s.level) : ''}</span>
          <a class="btn xs ${s.spots_left > 0 ? 'lime' : 'ghost'}" href="${s.spots_left > 0 ? (logged ? '#/app/slots' : '#/signup') : '#/signup'}">${s.spots_left > 0 ? 'Book' : 'Waitlist'}</a>
        </div>
      </div>`).join('')}</div>`;
  } else {
    sbx.innerHTML = `<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;padding:28px">
      <div><h3 class="disp" style="font-size:28px;margin:0 0 6px">New slots open every week</h3>
      <p class="muted" style="margin:0;font-size:14px;max-width:440px">Sign in to see the full schedule and book your spot the moment it opens.</p></div>
      <a class="btn lime" href="#/signup">Create your account ${icon('right', 16)}</a></div>`;
  }

  // ---- pricing
  const pb = root.querySelector('#pricebox');
  if (packs.length) {
    pb.innerHTML = `<div class="pricing ${packs.length < 3 ? 'few' : ''}">${packs.map((p, i) => `
      <div class="price ${i === 0 ? 'hot' : ''}">
        ${i === 0 ? `<span class="badge y" style="margin-bottom:12px">Start here</span>` : ''}
        <div class="disp" style="font-size:24px">${esc(p.name)}</div>
        <div class="amt" style="margin-top:10px">${money(p.price)}<span style="font-size:16px;font-family:Inter;font-style:normal;color:var(--dim)"> EGP</span></div>
        <div class="tiny muted" style="margin-top:6px;letter-spacing:.1em;text-transform:uppercase">${p.sessions} session${p.sessions > 1 ? 's' : ''}</div>
        ${p.description ? `<p class="muted" style="font-size:14px;line-height:1.55;margin:14px 0 0">${esc(p.description)}</p>` : ''}
        <a class="btn ${i === 0 ? 'lime' : 'ghost'} wide" href="#/signup" style="margin-top:18px">Get started</a>
      </div>`).join('')}</div>`;
  } else {
    pb.innerHTML = `<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;padding:30px">
      <div><h3 class="disp" style="font-size:28px;margin:0 0 6px">Packages &amp; pricing</h3>
      <p class="muted" style="margin:0;font-size:14px;max-width:460px">Message us on Instagram and we will match a package to how often you play. Everything is managed inside your account once you join.</p></div>
      <a class="btn ghost" href="${esc(ig)}" target="_blank" rel="noopener">Ask about packages</a></div>`;
  }

  // ---- motion
  const nav = root.querySelector('#lnav');
  const img = root.querySelector('#heroimg');
  const HERO = { light: 'img/hero-light.jpg', dark: 'img/p2.jpg' };
  const setHero = () => {
    if (!img) return;
    const want = themeOn() ? HERO.light : HERO.dark;
    if (img.getAttribute('src') !== want) {
      img.setAttribute('src', want);
      img.setAttribute('alt', themeOn() ? 'Player training on the Vamos padel court at dusk' : 'Vamos padel court at dusk');
    }
  };
  window.addEventListener('vamos-theme', setHero);
  let raf = 0;
  const onScroll = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const y = window.scrollY;
      nav.classList.toggle('solid', y > 40);
      if (img && y < window.innerHeight * 1.2) img.style.transform = `scale(1.1) translateY(${y * 0.16}px)`;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const io = reveal(root);
  root._cleanup = () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('vamos-theme', setHero); io.disconnect(); };
  return root;
}
