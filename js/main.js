// Entry point — wires everything together.
import { bus, state, $, $$ } from './bus.js';
import { renderAll } from './render.js?v=4';
import { initEffects } from './effects.js';
import { K, D } from './korosuke.js';
import { runIntro } from './intro.js';
import { Tour } from './tour.js?v=5';
import { initSmoke } from './smoke.js?v=4';
import { initChat } from './chat.js';
import { initContact } from './contact.js?v=4';
import { Pouch } from './pouch.js?v=5';
import { Book } from './book.js';
import { initFunny } from './funny.js';

history.scrollRestoration = 'manual';
scrollTo(0, 0);

renderAll();
Pouch.init();
Book.init();
initEffects();
initFunny();
initSmoke();
initChat();
initContact();
initNav();

// easter egg: type "kiteretsu" anywhere
let typed = '';
addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea')) return;
  typed = (typed + e.key.toLowerCase()).slice(-9);
  if (typed === 'kiteretsu') { K.robot.celebrate?.(); bus.emit('tour:aside', D.korosuke.easterEgg); }
});

(async () => {
  await K.init();
  const { voiceOn } = await runIntro();
  Tour.start({ muted: !voiceOn });
})();

function initNav() {
  const nav = $('#nav'), burger = $('#nav-burger');
  burger.addEventListener('click', () => { const open = !nav.classList.contains('open'); nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); });
  $$('.nav-links a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));
}
