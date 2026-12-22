// What the older tracker counts, as TeleMoe events (names and properties: telemoe.catalogue.json).
const id = (d) => String(d.id ?? d.tg ?? '');

const EVENTS = {
  language_switch: (d) => ['language_switch', { to: d.l }],
  video_play: (d) => ['video_play', { video: id(d) }],
  outbound_click: (d) => ['outbound_click', { target: d.tg }],
  news_link_click: (d) => ['news_link_click', { news: String(d.id ?? '') }],
  gallery_open: (d) => ['gallery_open', { image: String(d.id ?? '') }],
  gallery_credit_click: (d) => ['gallery_credit_click', { image: String(d.id ?? '') }],
  loader_timing: (d) => ['loader_timing', undefined, { ms: d.ms }],
  section_dwell: (d) => ['section_time', { section: d.s }, { ms: d.ms }],
};

/** [name, props, extra] for TeleMoe's track(), or null. Page views go through view() instead. */
export const forTeleMoe = (type, data) => EVENTS[type]?.(data) ?? null;
