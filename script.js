// Aditi Talekar — portfolio interactions

(function () {
  const header = document.getElementById('siteHeader');
  const nav = document.getElementById('primaryNav');
  const menuBtn = document.getElementById('menuBtn');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header gets a background once we leave the hero */
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* mobile menu */
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = 'Menu';
      });
    });
  }

  /* active nav link */
  const sections = [...document.querySelectorAll('section[id]')];
  const links = [...nav.querySelectorAll('a')];

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) =>
            link.classList.toggle('is-active', link.hash === '#' + entry.target.id)
          );
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach((section) => spy.observe(section));

    /* gentle reveal */
    const reveals = document.querySelectorAll('.reveal');
    if (reduced) {
      reveals.forEach((el) => el.classList.add('is-in'));
    } else {
      const revealer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              revealer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -10% 0px', threshold: 0.12 }
      );
      reveals.forEach((el) => revealer.observe(el));
    }
  }

  /* ——— the smile ———
     a feathered mouth patch fades in slowly, holds, and eases back out,
     on an unhurried irregular loop so it never feels mechanical */
  const smile = document.querySelector('.smile');

  if (smile && !reduced) {
    const wait = (min, max) => min + Math.random() * (max - min);

    const cycle = () => {
      window.setTimeout(() => {
        smile.classList.add('is-smiling');
        window.setTimeout(() => {
          smile.classList.remove('is-smiling');
          window.setTimeout(cycle, wait(3600, 7200));
        }, wait(4800, 7600));
      }, wait(2200, 4200));
    };

    cycle();
  }
})();
