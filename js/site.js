{
  const root = document.documentElement;
  root.classList.add('js');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Experience timeline, drawn from these rows. Dates are year + month (1-12).
  const start = { y: 2021, m: 1 };
  const years = 6; // 2021 to the start of 2027
  const today = new Date();
  const now = { y: today.getFullYear(), m: today.getMonth() + 1 };
  const jobs = [
    { name: 'ThriceZed Media', from: { y: 2021, m: 1 }, to: null },
    { name: 'The Punch', from: { y: 2026, m: 3 }, to: { y: 2026, m: 3.5 } },
    { name: 'UNCSA Summer Film Intensive', from: { y: 2026, m: 6 }, to: { y: 2026, m: 7 } },
    { name: 'Autobell Car Wash', from: { y: 2026, m: 9 }, to: null }
  ];
  const pos = d => Math.min(100, Math.max(0, ((d.y - start.y) * 12 + (d.m - start.m)) / (years * 12) * 100));

  const rows = document.querySelector('.tl-rows');
  const axis = document.querySelector('.tl-axis');
  if (rows && axis) {
    rows.innerHTML = jobs.map((j, i) => {
      const a = pos(j.from);
      const b = pos(j.to || now);
      const w = Math.max(b - a, 0.8);
      const short = w < 14;
      const cls = 'tl-bar' + (short ? ' short' : '') + (j.to ? '' : ' now');
      const label = short ? '' : j.name;
      const tag = short ? `<span class="tl-tag" style="left:calc(${a + w}% + 4px)">${j.name}</span>` : '';
      const flip = short && a + w > 62;
      const tagOut = flip
        ? `<span class="tl-tag" style="right:calc(${100 - a}% + 4px);padding-left:0;padding-right:.6rem">${j.name}</span>`
        : tag;
      return `<div class="tl-row"><div class="${cls}" style="left:${a}%;width:${w}%;transition-delay:${i * 0.12}s">${label}</div>${tagOut}</div>`;
    }).join('');
    axis.innerHTML = Array.from({ length: years }, (_, i) => `<span>${start.y + i}</span>`).join('');
  }

  // Reveal sections with the angled wipe as they come into view.
  const items = document.querySelectorAll('.rv');
  if (still || !('IntersectionObserver' in window)) {
    items.forEach(e => e.classList.add('lit'));
  } else {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('lit'); reveal.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    items.forEach(e => reveal.observe(e));
  }

  // Top bar: hairline once scrolled, and mark the section in view.
  const bar = document.querySelector('.bar');
  const onScroll = () => bar.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const links = [...document.querySelectorAll('.bar nav a')];
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(a => {
    const s = document.querySelector(a.getAttribute('href'));
    if (s) spy.observe(s);
  });

  // The portrait drifts a little behind the logo as the pointer moves.
  const mark = document.querySelector('.mark');
  if (mark && !still && window.matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', e => {
      const x = (e.clientX / window.innerWidth - 0.5) * -18;
      const y = (e.clientY / window.innerHeight - 0.5) * -12;
      mark.style.setProperty('--px', x.toFixed(1) + 'px');
      mark.style.setProperty('--py', y.toFixed(1) + 'px');
    }, { passive: true });
  }
}
