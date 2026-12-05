export function startBackdrop(backdrop, sections, { onChange } = {}) {
  if (!backdrop || !sections?.length) return () => {};
  const arts = new Map([...backdrop.querySelectorAll('[data-art]')].map((el) => [el.dataset.art, el]));
  let current = null;
  const show = (name) => {
    if (!name || name === current || !arts.has(name)) return;
    current = name;
    arts.forEach((el, key) => el.classList.toggle('is-active', key === name));
    onChange?.(name);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) show(e.target.dataset.art); });
  }, { rootMargin: '-50% 0px -50% 0px' });
  sections.forEach((s) => io.observe(s));
  show(sections[0]?.dataset.art);
  return () => io.disconnect();
}
