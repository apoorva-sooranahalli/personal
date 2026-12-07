const root = document.body;
const quietMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(pointer: fine)');
const touchPreview = new URLSearchParams(location.search).get('preview') === 'touch';
const about = document.querySelector('#about');
const work = document.querySelector('#work');
const hero = document.querySelector('#main-character');
const cursor = document.querySelector('.motion-cursor');
const panels = work.querySelector('.panels');

const filmControls = document.createElement('div');
filmControls.className = 'film-controls';
const filmButtons = ['Previous', 'Next'].map((label, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-label', label + ' work result');
  button.addEventListener('click', () => {
    const first = panels.firstElementChild;
    const step = first.nextElementSibling.offsetLeft - first.offsetLeft;
    panels.scrollBy({ left: step * (index ? 1 : -1), behavior: quietMotion.matches ? 'instant' : 'smooth' });
  });
  filmControls.append(button);
  return button;
});
panels.after(filmControls);

function updateFilmControls() {
  filmButtons[0].disabled = panels.scrollLeft < 2;
  filmButtons[1].disabled = panels.scrollLeft + panels.clientWidth >= panels.scrollWidth - 2;
}
panels.addEventListener('scroll', updateFilmControls, { passive: true });
window.addEventListener('resize', updateFilmControls);

const chapters = [...document.querySelectorAll('section[id]')].filter(section => section !== hero);
const entrances = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    entry.target.classList.toggle('entered', entry.isIntersecting);
  });
}, { rootMargin: '0px 0px -18% 0px' });
chapters.forEach(section => {
  entrances.observe(section);
  if (section === about || section === work || section.id === 'build') return;
  const line = document.createElement('div');
  line.className = 'chapter-wave';
  line.setAttribute('aria-hidden', 'true');
  section.prepend(line);
});

const convergenceObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => entry.target.classList.toggle('in-view', entry.isIntersecting));
}, { threshold: .55 });
document.querySelectorAll('.convergence').forEach(line => convergenceObserver.observe(line));
updateFilmControls();

function resetPointer() {
  document.documentElement.classList.remove('custom-pointer');
  cursor.classList.remove('tracking');
  hero.style.removeProperty('--drift-x');
  hero.style.removeProperty('--drift-y');
}

window.addEventListener('pointermove', event => {
  if (touchPreview || !finePointer.matches || quietMotion.matches || event.pointerType !== 'mouse' ||
      event.target.closest('dialog')) {
    resetPointer();
    return;
  }
  const pointerX = event.clientX;
  const pointerY = event.clientY;
  cursor.style.transform = 'translate3d(' + pointerX + 'px,' + pointerY + 'px,0)';
  document.documentElement.classList.add('custom-pointer');
  cursor.classList.add('tracking');
  cursor.classList.toggle('over-control', Boolean(event.target.closest('a, button')));
  cursor.classList.toggle('over-text', Boolean(event.target.closest('p, blockquote')));
  const depthX = pointerX / window.innerWidth - .5;
  const depthY = pointerY / window.innerHeight - .5;
  const drift = 58;
  hero.style.setProperty('--drift-x', (depthX * drift) + 'px');
  hero.style.setProperty('--drift-y', (depthY * drift) + 'px');
}, { passive: true });
document.documentElement.addEventListener('pointerleave', resetPointer);
window.addEventListener('blur', resetPointer);
quietMotion.addEventListener('change', resetPointer);
finePointer.addEventListener('change', resetPointer);

window.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !cursor.classList.contains('tracking')) return;
  const pulse = document.createElement('div');
  pulse.className = 'pointer-pulse';
  pulse.setAttribute('aria-hidden', 'true');
  pulse.style.left = event.clientX + 'px';
  pulse.style.top = event.clientY + 'px';
  pulse.addEventListener('animationend', () => pulse.remove(), { once: true });
  root.append(pulse);
});

let scrollFrame = 0;
function updateScrollMotion() {
  scrollFrame = 0;
  if (quietMotion.matches) return;
  const progress = Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight));
  hero.style.setProperty('--hero-rise', (-progress * 48) + 'px');
  hero.style.setProperty('--hero-fade', String(1 - progress * .5));
}
function queueScrollMotion() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollMotion);
}
window.addEventListener('scroll', queueScrollMotion, { passive: true });
window.addEventListener('resize', queueScrollMotion);
queueScrollMotion();

const mediaDialog = document.querySelector('.media-dialog');
const mediaTitle = mediaDialog.querySelector('#media-title');
const mediaContent = mediaDialog.querySelector('.media-content');
const mediaActions = mediaDialog.querySelector('.media-actions');

function showMedia(title, content, actions) {
  resetPointer();
  mediaTitle.textContent = title;
  mediaContent.replaceChildren(content);
  mediaActions.replaceChildren(...actions);
  mediaActions.hidden = actions.length === 0;
  mediaDialog.showModal();
}

document.querySelectorAll('[data-project]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const external = document.createElement('a');
    external.href = link.href;
    external.target = '_blank';
    external.rel = 'noopener';
    external.textContent = 'Open website';
    const thumbnail = link.querySelector('img');
    if (thumbnail) {
      showMedia(link.dataset.project, thumbnail.cloneNode(), [external]);
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = link.dataset.project + ' homepage';
    frame.referrerPolicy = 'no-referrer';
    frame.src = link.href;
    const hint = document.createElement('span');
    hint.textContent = 'If the preview is blank, open the website directly.';
    showMedia(link.dataset.project, frame, [hint, external]);
  });
});

const photos = [...document.querySelectorAll('button.mosaic-cell')];
let photoIndex = 0;

function setPhoto(index) {
  photoIndex = (index + photos.length) % photos.length;
  const thumbnail = photos[photoIndex].querySelector('img');
  const image = document.createElement('img');
  image.src = thumbnail.currentSrc || thumbnail.src;
  image.alt = thumbnail.alt;
  const figure = document.createElement('figure');
  const note = document.createElement('figcaption');
  note.textContent = photos[photoIndex].dataset.note;
  figure.append(image, note);
  mediaTitle.textContent = thumbnail.alt;
  mediaContent.replaceChildren(figure);
}

const photoControls = ['Previous photo', 'Next photo'].map((label, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => setPhoto(photoIndex + (index === 0 ? -1 : 1)));
  return button;
});

photos.forEach((button, index) => button.addEventListener('click', () => {
  showMedia('', document.createElement('div'), photoControls);
  setPhoto(index);
}));

mediaDialog.querySelector('.media-close').addEventListener('click', () => mediaDialog.close());
mediaDialog.addEventListener('click', event => {
  if (event.target === mediaDialog) mediaDialog.close();
});
mediaDialog.addEventListener('close', () => {
  mediaContent.replaceChildren();
  mediaActions.replaceChildren();
});

document.querySelectorAll('.receipt-open').forEach(button => {
  button.addEventListener('click', () => {
    const panel = button.closest('.panel');
    const detail = panel.querySelector('.receipt-detail').cloneNode(true);
    const result = panel.querySelector('.p-stat').cloneNode(true);
    const content = document.createElement('div');
    content.className = 'receipt-content';
    detail.hidden = false;
    content.append(result, detail);
    showMedia(panel.querySelector('.p-title').textContent, content, []);
  });
});

const domain = document.querySelector('.domain-dialog');
const veil = document.querySelector('.domain-transition');
document.querySelectorAll('[data-open-domain]').forEach(portal => {
  portal.addEventListener('click', () => {
    resetPointer();
    domain.showModal();
  });
});
domain.querySelector('.domain-close').addEventListener('click', () => domain.close());
domain.addEventListener('click', event => {
  if (event.target === domain) domain.close();
});

function arrive(destination) {
  if (location.hash !== '#' + destination.id) history.pushState(null, '', '#' + destination.id);
  destination.scrollIntoView({ behavior: 'instant', block: 'start' });
  const heading = destination.querySelector('h2');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

let travelling = false;
document.querySelectorAll('.domain-paths a, a[data-route]').forEach(link => {
  link.addEventListener('click', async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (travelling) return;
    const destination = document.querySelector(link.hash);
    if (domain.open) domain.close();
    if (quietMotion.matches || !veil.animate) {
      arrive(destination);
      return;
    }
    travelling = true;
    const route = destination.id === 'build' ? 'purple' : link.dataset.route;
    veil.dataset.route = route || 'purple';
    const origin = route === 'blue' ? '35% 50%' : route === 'red' ? '65% 50%' : '50% 50%';
    const closed = { opacity: 0, clipPath: 'circle(0% at ' + origin + ')' };
    const expanded = { opacity: 1, clipPath: 'circle(100% at ' + origin + ')' };
    const cover = veil.animate([closed, expanded], { duration: 340, easing: 'ease-in', fill: 'forwards' });
    try {
      await cover.finished;
      arrive(destination);
      const uncover = veil.animate([expanded, closed], { duration: 500, easing: 'ease-out' });
      cover.cancel();
      await uncover.finished;
    } finally {
      cover.cancel();
      travelling = false;
    }
  });
});
