import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { api, errorText } from '../lib/api.js';
import { AdminIcon, StateBox, Sticker } from './AdminIcon.jsx';

const PLATFORMS = {
  x: 'X (Twitter)',
  youtube: 'YouTube',
  twitch: 'Twitch',
  twitcasting: 'TwitCasting',
  instagram: 'Instagram',
  bluesky: 'Bluesky',
  fanbox: 'PixivFANBOX',
  litlink: 'lit.link',
  hakoniwalily: 'ハコニワリリィ Official',
  booth: 'BOOTH',
};
const LANG_NAMES = { ja: '日本語', en: 'English' };

function BarList({ rows, emptyLabel }) {
  const { lang } = useI18n();
  const locale = lang === 'ja' ? 'ja-JP' : 'en-US';
  const fmt = (n) => new Intl.NumberFormat(locale).format(n);
  if (!rows.length) return <StateBox text={emptyLabel} small />;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="bars">
      {rows.map((r, i) => (
        <li key={`${r.label}-${i}`} className="bars__row">
          <span className="bars__rank" aria-hidden="true">{i + 1}</span>
          <span className="bars__label" title={r.label}>{r.label}</span>
          <span className="bars__value">{r.display ?? fmt(r.value)}</span>
          <span className="bars__track" aria-hidden="true">
            <span className="bars__fill" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function VisitsChart({ kind, points }) {
  const { t, lang } = useI18n();
  const locale = lang === 'ja' ? 'ja-JP' : 'en-US';
  const fmt = (n) => new Intl.NumberFormat(locale).format(n);
  const fmtCompact = (n) => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n);

  const boxRef = useRef(null);
  const [boxWidth, setBoxWidth] = useState(720);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    setBoxWidth(Math.max(300, Math.round(box.clientWidth || 720)));
    let lastW = box.clientWidth;
    const ro = new ResizeObserver(() => {
      if (Math.abs(box.clientWidth - lastW) > 30) {
        lastW = box.clientWidth;
        setBoxWidth(Math.max(300, Math.round(box.clientWidth || 720)));
      }
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setActive(-1);
  }, [kind, points]);

  const W = boxWidth;
  const H = W < 480 ? 200 : 240;
  const padL = 40;
  const padB = 26;
  const padT = 12;
  const max = Math.max(1, ...points.map((p) => p.visits));
  const step = points.length ? (W - padL) / points.length : W - padL;
  const barW = Math.max(3, step * 0.68);
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  const labelEvery = kind === 'daily' ? (W < 480 ? 7 : 5) : (W < 480 ? 3 : 1);

  const periodLabel = (key) => {
    if (kind === 'monthly') {
      return new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));
    }
    const [, m, d] = key.split('-').map(Number);
    return `${m}/${d}`;
  };

  const periodLong = (key) => {
    if (kind === 'monthly') {
      return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));
    }
    const s = new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      weekday: kind === 'daily' ? 'short' : undefined,
      timeZone: 'UTC',
    }).format(new Date(`${key}T00:00:00Z`));
    return kind === 'weekly' ? `${s} –` : s;
  };

  const activePoint = active >= 0 ? points[active] : null;
  const activePct = active >= 0 ? (padL + active * step + step / 2) / W : 0.5;
  const activeTop = activePoint ? y(activePoint.visits) : 0;

  return (
    <div
      className="chart-box"
      ref={boxRef}
      tabIndex={0}
      onPointerLeave={() => setActive(-1)}
      onFocus={() => setActive((prev) => (prev < 0 ? points.length - 1 : prev))}
      onBlur={() => setActive(-1)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); setActive((p) => Math.max(0, p - 1)); }
        if (e.key === 'ArrowRight') { e.preventDefault(); setActive((p) => Math.min(points.length - 1, p + 1)); }
      }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="chart" role="img" aria-label={t(`analytics.${kind}`)}>
        {[0.5, 1].map((f) => (
          <g key={f}>
            <line x1={padL} x2={W} y1={y(max * f)} y2={y(max * f)} className="chart__grid" />
            <text x={padL - 8} y={y(max * f) + 4} textAnchor="end" className="chart__tick">
              {fmtCompact(Math.round(max * f))}
            </text>
          </g>
        ))}
        <line x1={padL} x2={W} y1={y(0)} y2={y(0)} className="chart__axis" />
        <text x={padL - 8} y={y(0) + 4} textAnchor="end" className="chart__tick">0</text>
        {points.map((p, i) => {
          const x = padL + i * step + (step - barW) / 2;
          const last = i === points.length - 1;
          const showLabel = (points.length - 1 - i) % labelEvery === 0;
          return (
            <g key={p.key}>
              <g
                className={`chart__col${active === i ? ' is-active' : ''}`}
                data-i={i}
                onPointerEnter={() => setActive(i)}
                onClick={() => setActive((prev) => (prev === i ? -1 : i))}
              >
                <title>{`${p.key}: ${t('analytics.visitsN', { n: fmt(p.visits) })} · ${t('analytics.uniquesN', { n: fmt(p.uniques) })}`}</title>
                <rect x={padL + i * step} y={padT} width={step} height={H - padT - padB} rx={6} className="chart__bg" />
                <rect x={x} y={y(p.visits)} width={barW} height={Math.max(0, y(0) - y(p.visits))} rx={3} className="chart__bar" />
                <rect x={x + barW * 0.2} y={y(p.uniques)} width={barW * 0.6} height={Math.max(0, y(0) - y(p.uniques))} rx={2} className="chart__bar chart__bar--inner" />
                <rect x={padL + i * step} y={0} width={step} height={H} className="chart__hit" />
              </g>
              {showLabel && (
                <text
                  x={last ? W : padL + i * step + step / 2}
                  y={H - 6}
                  textAnchor={last ? 'end' : 'middle'}
                  className="chart__tick"
                >
                  {periodLabel(p.key)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div
        className="chart-tip"
        aria-live="polite"
        hidden={!activePoint}
        style={activePoint ? {
          left: `${activePct * 100}%`,
          top: `${(activeTop / H) * 100}%`,
          translate: `${activePct < 0.18 ? '-12%' : activePct > 0.82 ? '-88%' : '-50%'} calc(-100% - 8px)`,
        } : undefined}
      >
        {activePoint && (
          <>
            <strong>{periodLong(activePoint.key)}</strong>{' '}
            {t('analytics.visitsN', { n: fmt(activePoint.visits) })} · {t('analytics.uniquesN', { n: fmt(activePoint.uniques) })}
          </>
        )}
      </div>
    </div>
  );
}

function HoursChart({ hours }) {
  const { t, lang } = useI18n();
  const locale = lang === 'ja' ? 'ja-JP' : 'en-US';
  const fmt = (n) => new Intl.NumberFormat(locale).format(n);
  const W = 300;
  const H = 120;
  const padB = 18;
  const max = Math.max(1, ...hours.map((h) => h.value));
  const peak = hours.reduce((best, h, i) => (h.value > hours[best].value ? i : best), 0);
  const step = W / 24;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart chart--hours" role="img" aria-label={t('analytics.hours')}>
        {hours.map((h, i) => {
          const bh = (H - padB - 4) * (h.value / max);
          return (
            <g key={h.key}>
              <title>{`${h.key}:00–${h.key}:59 JST · ${t('analytics.visitsN', { n: fmt(h.value) })}`}</title>
              <rect
                x={i * step + 1.5}
                y={H - padB - bh}
                width={step - 3}
                height={Math.max(bh, 1)}
                rx={2}
                className={`chart__bar chart__bar--inner${i === peak ? ' chart__bar--peak' : ''}`}
              />
              {i % 6 === 0 && (
                <text x={i * step + step / 2} y={H - 4} textAnchor="middle" className="chart__tick">
                  {String(i)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <p className="chart-note">{t('analytics.peakHour', { h: hours[peak].key, n: fmt(hours[peak].value) })}</p>
    </div>
  );
}

const ANALYTICS_TABS = ['overview', 'audience', 'traffic', 'engagement'];

export function AnalyticsSection() {
  const { t, lang } = useI18n();
  const [range, setRange] = useState(30);
  const [chartKind, setChartKind] = useState('daily');
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errMsg, setErrMsg] = useState('');

  const locale = lang === 'ja' ? 'ja-JP' : 'en-US';
  const fmt = (n) => new Intl.NumberFormat(locale).format(n);
  const fmtSeconds1 = (ms) => (ms == null ? '—'
    : t('analytics.seconds', { n: new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ms / 1000) }));
  const duration = (ms) => {
    if (ms == null) return '—';
    const s = Math.round(ms / 1000);
    return s < 60 ? t('analytics.seconds', { n: s }) : t('analytics.minutes', { m: Math.floor(s / 60), s: s % 60 });
  };
  const countryName = (code) => {
    if (!/^[A-Z]{2}$/.test(code)) return t('analytics.unknown');
    try { return new Intl.DisplayNames([locale], { type: 'region' }).of(code) || code; } catch { return code; }
  };

  const load = useCallback(async (r = range) => {
    setStatus('loading');
    try {
      const res = await api(`admin/analytics?range=${r}`);
      setData(res);
      setStatus('ready');
    } catch (err) {
      setErrMsg(errorText(err));
      setStatus('error');
    }
  }, [range]);

  useEffect(() => {
    load(range);
  }, [range, load]);

  const head = (
    <div className="block-head">
      <h2><Sticker small pink>{t('analytics.title')}</Sticker></h2>
      <p className="block-head__note">{t('analytics.hint')}</p>
    </div>
  );

  if (status === 'loading' && !data) {
    return (
      <div id="analytics" aria-busy="true">
        {head}
        <div className="kpis">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton skeleton--kpi" aria-hidden="true" />)}
        </div>
        <div className="skeleton skeleton--chart" aria-hidden="true" />
        <p className="visually-hidden">{t('common.loading')}</p>
      </div>
    );
  }

  if (status === 'error' && !data) {
    return (
      <div id="analytics">
        {head}
        <StateBox
          text={errMsg}
          kind="error"
          action={<button className="btn btn--ghost btn--sm" type="button" onClick={() => load(range)}>{t('common.retry')}</button>}
        />
      </div>
    );
  }

  if (!data) return null;

  const k = data.kpis;
  const pts = data.series[chartKind] || [];
  const totalShownVisits = pts.reduce((s, p) => s + p.visits, 0);
  const totalShownUniques = pts.reduce((s, p) => s + p.uniques, 0);
  const japan = data.countries.filter((c) => c.key === 'JP').reduce((s, c) => s + c.value, 0);
  const known = data.countries.reduce((s, c) => s + c.value, 0);

  return (
    <div id="analytics" aria-busy={status === 'loading'}>
      {head}
      <div className="kpis">
        <div className="kpi">
          <p className="kpi__label"><AdminIcon name="sun" /><span>{t('analytics.today')}</span></p>
          <p className="kpi__value">{fmt(k.today.visits)}</p>
          <p className="kpi__sub">{t('analytics.uniquesN', { n: fmt(k.today.uniques) })}</p>
        </div>
        <div className="kpi">
          <p className="kpi__label"><AdminIcon name="calendar-days" /><span>{t('analytics.thisWeek')}</span></p>
          <p className="kpi__value">{fmt(k.week.visits)}</p>
          <p className="kpi__sub">{t('analytics.uniquesN', { n: fmt(k.week.uniques) })}</p>
        </div>
        <div className="kpi">
          <p className="kpi__label"><AdminIcon name="calendar" /><span>{t('analytics.thisMonth')}</span></p>
          <p className="kpi__value">{fmt(k.month.visits)}</p>
          <p className="kpi__sub">{t('analytics.uniquesN', { n: fmt(k.month.uniques) })}</p>
        </div>
      </div>

      <div className="analytics-tabs" role="tablist" aria-label={t('analytics.title')}>
        {ANALYTICS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            className="analytics-tab"
            aria-selected={String(activeTab === tab)}
            onClick={() => setActiveTab(tab)}
          >
            {t(`analytics.tabs.${tab}`)}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div role="tabpanel">
          <section className="panel">
            <div className="panel__head">
              <div>
                <h2><AdminIcon name="chart-column" /><span>{t('analytics.visits')}</span></h2>
                <p className="panel__total">
                  {t('analytics.totalShown', { visits: fmt(totalShownVisits), uniques: fmt(totalShownUniques) })}
                </p>
              </div>
              <div className="segmented" role="radiogroup" aria-label={t('analytics.visits')}>
                {[['daily', t('analytics.daily')], ['weekly', t('analytics.weekly')], ['monthly', t('analytics.monthly')]].map(([v, label]) => (
                  <label key={v}>
                    <input
                      type="radio"
                      name="chart-kind"
                      value={v}
                      checked={chartKind === v}
                      onChange={() => setChartKind(v)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
            <VisitsChart kind={chartKind} points={pts} />
            <p className="chart-legend">
              <span><i className="chart-legend__key" />{t('analytics.visitsLegend')}</span>
              <span><i className="chart-legend__key chart-legend__key--inner" />{t('analytics.uniquesLegend')}</span>
            </p>
          </section>

          <div className="paper range-bar">
            <h2><AdminIcon name="sliders-horizontal" /><span>{t('analytics.breakdownFor')}</span></h2>
            <div className="segmented" role="radiogroup" aria-label={t('analytics.breakdownFor')}>
              {[7, 30, 90, 365].map((r) => (
                <label key={r}>
                  <input
                    type="radio"
                    name="range"
                    value={String(r)}
                    checked={range === r}
                    onChange={() => setRange(r)}
                  />
                  <span>{t(`analytics.range${r}`)}</span>
                </label>
              ))}
            </div>
            <span className="form-hint">{t('analytics.rangeVisits', { n: fmt(k.range.visits) })}</span>
          </div>

          <div className="kpis kpis--range">
            <div className="kpi">
              <p className="kpi__label"><AdminIcon name="timer" /><span>{t('analytics.avgVisit')}</span></p>
              <p className="kpi__value">{duration(k.avgVisitMs)}</p>
              <p className="kpi__sub">{t('analytics.inRange', { n: range })}</p>
            </div>
            <div className="kpi">
              <p className="kpi__label"><AdminIcon name="loader" /><span>{t('analytics.avgLoading')}</span></p>
              <p className="kpi__value">{fmtSeconds1(k.avgLoaderMs)}</p>
              <p className="kpi__sub">{t('analytics.inRange', { n: range })}</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'audience' && (
        <div role="tabpanel">
          <div className="stat-grid">
            <section className="panel panel--stat">
              <h2><AdminIcon name="smartphone" /><span>{t('analytics.devices')}</span></h2>
              <BarList
                emptyLabel={t('analytics.noData')}
                rows={data.devices.map((r) => ({ label: t(`analytics.deviceNames.${r.key}`), value: r.value }))}
              />
            </section>
            <section className="panel panel--stat">
              <h2><AdminIcon name="globe" /><span>{t('analytics.browsers')}</span></h2>
              <BarList
                emptyLabel={t('analytics.noData')}
                rows={data.browsers.map((r) => ({ label: r.key, value: r.value }))}
              />
            </section>
            <section className="panel panel--stat">
              <h2><AdminIcon name="languages" /><span>{t('analytics.languages')}</span></h2>
              <div>
                <BarList
                  emptyLabel={t('analytics.noData')}
                  rows={data.languages.map((r) => ({ label: LANG_NAMES[r.key] || t('analytics.unknown'), value: r.value }))}
                />
                <p className="form-hint bars-note">
                  {t('analytics.switches', {
                    ja: fmt(data.langSwitches.find((s) => s.key === 'ja')?.value || 0),
                    en: fmt(data.langSwitches.find((s) => s.key === 'en')?.value || 0),
                  })}
                </p>
              </div>
            </section>
            <section className="panel panel--stat">
              <h2><AdminIcon name="map-pin" /><span>{t('analytics.countries')}</span></h2>
              <div>
                <p className="form-hint bars-lead">
                  {t('analytics.japanShare', { pct: known ? Math.round((japan / known) * 100) : 0 })}
                </p>
                <BarList
                  emptyLabel={t('analytics.noData')}
                  rows={data.countries.map((r) => ({ label: countryName(r.key), value: r.value }))}
                />
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === 'traffic' && (
        <div role="tabpanel">
          <div className="stat-grid">
            <section className="panel panel--stat">
              <h2><AdminIcon name="link" /><span>{t('analytics.sources')}</span></h2>
              <BarList
                emptyLabel={t('analytics.noData')}
                rows={data.sources.map((r) => ({ label: r.key || t('analytics.direct'), value: r.value }))}
              />
            </section>
            <section className="panel panel--stat">
              <h2><AdminIcon name="clock" /><span>{t('analytics.hours')}</span></h2>
              <p className="form-hint">{t('analytics.hoursHint')}</p>
              {data.hours.some((h) => h.value) ? (
                <HoursChart hours={data.hours} />
              ) : (
                <StateBox text={t('analytics.noData')} small />
              )}
            </section>
          </div>
        </div>
      )}

      {activeTab === 'engagement' && (
        <div role="tabpanel">
          <div className="stat-grid">
            <section className="panel panel--stat">
              <h2><AdminIcon name="layers" /><span>{t('analytics.sections')}</span></h2>
              <p className="form-hint">{t('analytics.sectionsHint')}</p>
              <BarList
                emptyLabel={t('analytics.noData')}
                rows={data.sections.filter((s) => s.reach).map((s) => ({
                  label: t(`analytics.sectionNames.${s.key}`),
                  value: s.reachPct,
                  display: `${s.reachPct}% · ${duration(s.avgMs)}`,
                }))}
              />
            </section>
            <section className="panel panel--stat">
              <h2><AdminIcon name="circle-play" /><span>{t('analytics.videoPlays')}</span></h2>
              <BarList
                emptyLabel={t('analytics.noData')}
                rows={data.videoPlays.map((r) => ({ label: r.name || t('analytics.removedItem', { id: r.key }), value: r.value }))}
              />
            </section>
            <section className="panel panel--stat">
              <h2><AdminIcon name="mouse-pointer-click" /><span>{t('analytics.socialClicks')}</span></h2>
              <BarList
                emptyLabel={t('analytics.noData')}
                rows={data.outbound.map((r) => ({ label: PLATFORMS[r.key] || r.key, value: r.value }))}
              />
            </section>
            <section className="panel panel--stat">
              <h2><AdminIcon name="newspaper" /><span>{t('analytics.newsLinks')}</span></h2>
              <BarList
                emptyLabel={t('analytics.noData')}
                rows={data.newsLinks.map((r) => ({ label: r.name || t('analytics.removedItem', { id: r.key }), value: r.value }))}
              />
            </section>
            <section className="panel panel--stat">
              <h2><AdminIcon name="images" /><span>{t('analytics.gallery')}</span></h2>
              <p className="form-hint">{t('analytics.galleryHint')}</p>
              <BarList
                emptyLabel={t('analytics.noData')}
                rows={data.gallery.map((r) => ({
                  label: r.name || t('analytics.removedItem', { id: r.key }),
                  value: r.opens,
                  display: t('analytics.opensCredits', { opens: fmt(r.opens), credits: fmt(r.creditClicks) }),
                }))}
              />
            </section>
          </div>
        </div>
      )}

      <p className="paper privacy-note">
        <AdminIcon name="shield-check" />
        <span>{t('analytics.privacyNote')}</span>
      </p>
    </div>
  );
}
