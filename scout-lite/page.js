import QRCode from './qrcode.bundle.js';
import { completedSteps, pageUrl, DEMO_STEP_MS, DEMO_STEP_COUNT } from './logic.js';

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const steps = [...document.querySelectorAll('.timeline li')];
const demo = document.getElementById('demo');
const demoStatus = document.getElementById('demo-status');
let timer;

function paint(count) {
  steps.forEach((step, index) => {
    step.classList.toggle('done', index < count);
    step.querySelector('.step-status').textContent = index < count ? 'Complete' : 'Pending';
  });
  demoStatus.textContent = count === DEMO_STEP_COUNT ? 'Complete' : count === 0 ? 'Running…' : `${count}/5 complete`;
}

function play() {
  window.clearInterval(timer);
  if (motion.matches) { paint(DEMO_STEP_COUNT); return; }
  let elapsed = 0;
  paint(0);
  timer = window.setInterval(() => {
    elapsed += DEMO_STEP_MS;
    const count = completedSteps(elapsed);
    paint(count);
    if (count === DEMO_STEP_COUNT) window.clearInterval(timer);
  }, DEMO_STEP_MS);
}

const observer = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) { play(); observer.disconnect(); }
}, { threshold: 0.2 });
observer.observe(demo);
document.getElementById('replay').addEventListener('click', play);
motion.addEventListener('change', () => {
  if (motion.matches) { window.clearInterval(timer); paint(DEMO_STEP_COUNT); }
});

const url = pageUrl(window.location);
const canvas = document.getElementById('qr');
const qrStatus = document.getElementById('qr-status');
const download = document.getElementById('download-qr');
document.getElementById('page-url').textContent = url;

QRCode.toCanvas(canvas, url, { width: 220, margin: 3, errorCorrectionLevel: 'M' })
  .then(() => { download.disabled = false; })
  .catch(() => { qrStatus.textContent = 'QR code unavailable. You can still copy the page link.'; });

document.getElementById('copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(url);
    qrStatus.textContent = 'Link copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.getElementById('page-url'));
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    qrStatus.textContent = 'Select and copy the link shown under the QR code.';
  }
});
download.addEventListener('click', () => {
  const anchor = document.createElement('a');
  anchor.download = 'scout-lite-qr.png';
  anchor.href = canvas.toDataURL('image/png');
  anchor.click();
  qrStatus.textContent = 'QR code downloaded.';
});

const mobileToggle = document.querySelector('[aria-controls="site-mobile-menu"]');
const mobileMenu = document.getElementById('site-mobile-menu');
mobileToggle?.addEventListener('click', () => {
  const open = mobileToggle.getAttribute('aria-expanded') !== 'true';
  mobileToggle.setAttribute('aria-expanded', String(open));
  mobileMenu.hidden = !open;
});
const menus = [...document.querySelectorAll('.site-menu-toggle')];
function closeMenus() {
  menus.forEach(button => { button.setAttribute('aria-expanded', 'false'); button.parentElement.classList.remove('menu-open'); });
}
menus.forEach(button => button.addEventListener('click', () => {
  const open = button.getAttribute('aria-expanded') !== 'true';
  closeMenus();
  button.setAttribute('aria-expanded', String(open));
  button.parentElement.classList.toggle('menu-open', open);
}));
document.addEventListener('click', event => {
  if (!event.target.closest('.scout-site-nav .group')) closeMenus();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const activeMenu = menus.find(button => button.getAttribute('aria-expanded') === 'true');
  closeMenus();
  activeMenu?.focus();
  mobileMenu.hidden = true;
  mobileToggle?.setAttribute('aria-expanded', 'false');
});