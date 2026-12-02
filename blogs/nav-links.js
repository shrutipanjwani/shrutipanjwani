const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('nav .links a').forEach(link => {
  const label = link.textContent;
  const visual = document.createElement('span');
  visual.textContent = label;
  visual.setAttribute('aria-hidden', 'true');
  link.setAttribute('aria-label', label);
  link.replaceChildren(visual);
  let timer;
  const stop = () => {
    clearInterval(timer);
    visual.textContent = label;
    link.style.width = '';
  };
  const start = () => {
    stop();
    if (reducedMotion.matches) return;
    link.style.width = `${link.getBoundingClientRect().width}px`;
    link.style.display = 'inline-block';
    let position = 0;
    timer = setInterval(() => {
      visual.textContent = [...label].map((char, i) => i < position ? char : characters[Math.floor(Math.random() * characters.length)]).join('');
      position += 1 / 3;
      if (position >= label.length) stop();
    }, 30);
  };
  link.addEventListener('mouseenter', start);
  link.addEventListener('focus', start);
  link.addEventListener('mouseleave', stop);
  link.addEventListener('blur', stop);
});
