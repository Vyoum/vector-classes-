// Rolling numbers. The real number is always plain text in the page; this only animates it.
//   rolls(text)     HTML for a number whose digits roll in. Used by the build and the desk.
//   setNumber(el)   change a number on screen, rolling from the old digits to the new.
//   watchNumbers()  roll each .num once, when it first comes into view.
//   rollNumbers(el) roll the ones inside el now. motion.js calls it as el appears.
// The look, and the script-free version the desk uses, are in roll.css.
const DIGITS = '0123456789'.repeat(2).split('').map((d) => `<i>${d}</i>`).join('');

// One wheel per digit. The hidden real digit sets the width, so nothing on the page shifts.
const wheel = (digit, from, place) => `<span class="wheel" style="--from:${from};--to:${digit};--place:${place}"><span class="holds">${digit}</span><span class="reel">${DIGITS}</span></span>`;
function wheels(text, from = () => null) {
  let place = text.replace(/\D/g, '').length;
  return text.replace(/\d/g, (d) => { place--; return wheel(d, from(place) ?? 0, place); });
}
/** The number for readers and search engines, and beside it the wheels, which only eyes see. */
export const rolls = (text) => `<span class="roll go"><span class="said">${text}</span><span class="seen" aria-hidden="true">${wheels(String(text))}</span></span>`;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const digitsOf = (text) => text.replace(/\D/g, '').split('').reverse();

export function setNumber(el, text) {
  const old = el.dataset.now ?? el.textContent;
  if (old === text) return;
  el.dataset.now = text;
  if (calm()) { el.textContent = text; return; }
  const shape = (t) => t.replace(/\d/g, '0');
  if (el.querySelector('.wheel') && shape(old) === shape(text)) { // same length: just turn the wheels
    el.querySelector('.said').textContent = text;
    const now = text.replace(/\D/g, '');
    el.querySelectorAll('.wheel').forEach((w, i) => { w.style.setProperty('--at', now[i]); w.firstChild.textContent = now[i]; });
    return;
  }
  const before = digitsOf(old);
  el.innerHTML = `<span class="roll turn"><span class="said">${text}</span><span class="seen" aria-hidden="true">${wheels(text, (p) => before[p])}</span></span>`;
  const all = [...el.querySelectorAll('.wheel')];
  for (const w of all) w.style.setProperty('--at', w.style.getPropertyValue('--from'));
  el.offsetWidth; // settle on the old digits first
  for (const w of all) w.style.setProperty('--at', w.style.getPropertyValue('--to'));
}

const roll = (el) => { el.outerHTML = rolls(el.textContent); };
export function rollNumbers(el) { if (!calm()) el.querySelectorAll('.num').forEach(roll); }

export function watchNumbers(root = document) {
  if (calm() || !('IntersectionObserver' in window)) return;
  const seen = new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) { seen.unobserve(e.target); roll(e.target); }
  });
  for (const el of root.querySelectorAll('.num')) if (!el.closest('.piece')) seen.observe(el);
}
