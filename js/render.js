// Builds every section from PORTFOLIO_DATA, plus the small in-section interactions.
import { PORTFOLIO_DATA as D } from './data.js';
import { bus, state, $, $$, esc } from './bus.js';

const icon = (name, cls = '') => name ? `<img src="assets/icons/${name}.svg" alt="" class="${cls}" loading="lazy">` : '';

export function renderAll() {
  renderHero();
  renderJourney();
  renderExperience();
  renderEducation();
  renderCerts();
  renderChannels();
}

/* ---------- HERO ---------- */
function renderHero() {
  const p = D.profile;
  const [first, ...rest] = p.name.split(' ');
  const h1 = $('.hero-name');
  h1.innerHTML = `${esc(first)} ${esc(rest[0] || '')}<br><em>${esc(rest.slice(1).join(' '))}</em>`;
  h1.dataset.text = h1.textContent;
  $('#hero-role').innerHTML = `${esc(p.role)}<span class="sep">·</span>` + p.focus.map((f, i) => i === 0 ? `<em>${esc(f)}</em>` : esc(f)).join('<span class="sep">·</span>');
  $('#hero-tagline').textContent = p.tagline;
  $('#hero-bio').textContent = p.bio;
  $('#status-pill').textContent = p.status;
  $('#hud-loc').textContent = `${p.location.split('·')[0].trim().toUpperCase()}`;
  const img = $('#portrait'); img.src = p.photo;
  $('#stats').innerHTML = D.stats.map((s) => `<div>${esc(s.value)}<small>${esc(s.label)}</small></div>`).join('');
}

/* ---------- JOURNEY ---------- */
function renderJourney() {
  const track = $('#journey-track'), detail = $('#journey-detail');
  track.innerHTML = D.journey.map((j, i) => `<li class="jdot${j.now ? ' now' : ''}" tabindex="0" data-i="${i}"><b>${esc(j.year)}</b><span>${esc(j.title)}</span></li>`).join('');
  const show = (i) => {
    const j = D.journey[i];
    $$('.jdot', track).forEach((d) => d.classList.toggle('on', +d.dataset.i === i));
    detail.innerHTML = `<strong>${esc(j.year)} · ${esc(j.title)}</strong>${esc(j.text)}`;
  };
  track.addEventListener('mouseover', (e) => { const d = e.target.closest('.jdot'); if (d) show(+d.dataset.i); });
  track.addEventListener('focusin', (e) => { const d = e.target.closest('.jdot'); if (d) show(+d.dataset.i); });
  track.addEventListener('click', (e) => { const d = e.target.closest('.jdot'); if (d) show(+d.dataset.i); });
  show(D.journey.length - 1);
  bus.on('journey:show', show);
}

/* ---------- EXPERIENCE ---------- */
function renderExperience() {
  const el = $('#timeline');
  el.innerHTML = D.experience.map((x, xi) => {
    const open = xi < 2;
    const list = (b) => `<ul>${b.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
    const body = x.chapters
      ? `<div class="xp-tabs" role="tablist">${x.chapters.map((c, i) => `<button role="tab" aria-selected="${i === 0}" data-ch="${i}">${esc(c.label)}</button>`).join('')}</div>
         <div class="xp-panels">${x.chapters.map((c, i) => `<div role="tabpanel" ${i ? 'hidden' : ''} data-panel="${i}">${list(c.bullets)}</div>`).join('')}</div>`
      : list(x.bullets);
    return `<article class="card xp reveal${x.current ? ' current hot' : ''}" id="xp-${x.id}" data-open="${open}">
      <span class="xp-dot"></span>
      <div class="xp-top">
        <div><div class="xp-role">${esc(x.role)}${x.current ? '<span class="xp-live">ACTIVE</span>' : ''}</div><div class="xp-co">${esc(x.company)}</div></div>
        <div class="xp-meta">${esc(x.dates)}<br>${esc(x.location)}</div>
      </div>
      ${x.badge ? `<span class="xp-badge">${esc(x.badge)}</span>` : ''}
      <p class="xp-sum">${esc(x.summary)}</p>
      <div class="chips">${x.chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
      <div class="xp-body">${body}</div>
      <button class="xp-more" aria-expanded="${open}">${open ? '− Hide details' : '+ Show details'}</button>
    </article>`;
  }).join('');

  el.addEventListener('click', (e) => {
    const more = e.target.closest('.xp-more');
    if (more) {
      const card = more.closest('.xp'), open = card.dataset.open !== 'true';
      card.dataset.open = open; more.setAttribute('aria-expanded', open); more.textContent = open ? '− Hide details' : '+ Show details';
    }
    const tab = e.target.closest('[data-ch]');
    if (tab) selectChapter(tab.closest('.xp'), +tab.dataset.ch);
  });
  bus.on('xp:chapter', ({ id, i }) => { const card = $('#xp-' + id); if (card) { card.dataset.open = 'true'; selectChapter(card, i); } });
  bus.on('xp:highlight', (id) => $$('.xp', el).forEach((c) => c.classList.toggle('hot', c.id === 'xp-' + id || (c.classList.contains('current') && !id))));
}
function selectChapter(card, i) {
  $$('[data-ch]', card).forEach((b) => b.setAttribute('aria-selected', +b.dataset.ch === i));
  $$('[data-panel]', card).forEach((p) => (p.hidden = +p.dataset.panel !== i));
}

/* ---------- EDUCATION ---------- */
function renderEducation() {
  $('#edu-path').innerHTML = D.education.map((e) => `<article class="card edu reveal${e.main ? ' main' : ''}">
    <div class="edu-lvl">${esc(e.level)}${e.badge ? `<span class="edu-badge">● ${esc(e.badge)}</span>` : ''}</div>
    <h3>${esc(e.field)}</h3><div class="edu-school">${esc(e.school)}</div>
    <div class="edu-meta">${esc(e.dates)} · ${esc(e.place)}</div><p>${esc(e.note)}</p></article>`).join('');
}

/* ---------- CERTIFICATES ---------- */
function renderCerts() {
  const sets = { achievements: D.achievements, certifications: D.certifications };
  for (const [k, list] of Object.entries(sets)) {
    $('#stack-' + k).innerHTML = list.slice(0, 3).reverse().map((c) => `<img src="${esc(c.image)}" alt="" loading="lazy">`).join('');
    $('#count-' + k).textContent = list.length;
  }
}

/* ---------- CONTACT CHANNELS ---------- */
function renderChannels() {
  const p = D.profile, sig = '<span class="signal" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  $('#channels').innerHTML = `
    <button class="card channel" data-copy-email><span class="ic">✉</span><div><strong>Email</strong><small>${esc(p.email)}</small></div>${sig}</button>
    <a class="card channel" href="${esc(p.linkedin)}" target="_blank" rel="noopener"><span class="ic"><span style="font-weight:700;font-family:var(--f-display)">in</span></span><div><strong>LinkedIn</strong><small>linkedin.com/in/sakethnandan</small></div>${sig}</a>
    <a class="card channel" href="${esc(p.github)}" target="_blank" rel="noopener"><span class="ic">${icon('github')}</span><div><strong>GitHub</strong><small>github.com/Saketh-Nandn</small></div>${sig}</a>
    <button class="card channel" data-copy-phone><span class="ic">☎</span><div><strong>Phone</strong><small>${esc(p.phone)}</small></div>${sig}</button>
    <div class="card channel" style="cursor:default"><span class="ic">📄</span><div><strong>Résumé &amp; CV</strong><small>Read them right here</small></div>
      <button class="btn btn-ghost" data-open-doc="resume" style="padding:8px 12px;font-size:13px">Résumé</button><button class="btn btn-ghost" data-open-doc="cv" style="padding:8px 12px;font-size:13px">CV</button></div>`;
}
