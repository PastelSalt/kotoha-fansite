import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { useAdminUi } from '../context/AdminUiContext.jsx';
import { api, errorText, fieldErrorText, formatDate, todayJst, ytThumb } from '../lib/api.js';
import { AdminIcon, PageHead, StateBox, StatusPill } from '../components/AdminIcon.jsx';
import { LinksEditor } from '../components/LinksEditor.jsx';

const RELEASE_TYPES = ['single', 'album', 'ep', 'tie_in', 'cover', 'collab', 'other'];
const ytUrl = (id) => (id ? `https://www.youtube.com/watch?v=${id}` : '');

export const RESOURCES = {
  videos: {
    icon: 'circle-play',
    date: (i) => i.postedOn,
    title: (i) => i.title,
    thumb: (i) => ytThumb(i.youtubeId),
    fields: [
      { key: 'youtube', type: 'youtube', required: true, label: 'content.fields.youtube', help: 'content.fields.youtubeHelp', from: (i) => ytUrl(i.youtubeId) },
      { key: 'title', type: 'text', max: 200, required: true, label: 'content.fields.title' },
      { key: 'postedOn', type: 'date', required: true, label: 'content.fields.postedOn', initial: todayJst },
      { key: 'status', type: 'status' },
    ],
  },
  news: {
    icon: 'newspaper',
    date: (i) => i.postedOn,
    title: (i) => i.headline,
    text: (i) => i.summary,
    fields: [
      { key: 'postedOn', type: 'date', required: true, label: 'content.fields.postedOn', initial: todayJst },
      { key: 'headline', type: 'text', max: 200, required: true, label: 'content.fields.headline' },
      { key: 'summary', type: 'textarea', max: 500, required: true, label: 'content.fields.summary' },
      { key: 'links', type: 'links' },
      { key: 'status', type: 'status' },
    ],
  },
  achievements: {
    icon: 'trophy',
    date: (i) => i.achievedOn,
    title: (i) => i.text,
    fields: [
      { key: 'achievedOn', type: 'date', required: true, label: 'content.fields.achievedOn', initial: todayJst },
      { key: 'text', type: 'textarea', max: 500, required: true, label: 'content.fields.text' },
      { key: 'linkUrl', type: 'url', label: 'content.fields.linkUrlOptional' },
      { key: 'status', type: 'status' },
    ],
  },
  discography: {
    icon: 'disc-3',
    date: (i) => i.releasedOn,
    title: (i) => i.title,
    text: (i, t) => [t(`content.types.${i.releaseType}`), i.note].filter(Boolean).join(' · '),
    thumb: (i) => (i.youtubeId ? ytThumb(i.youtubeId) : null),
    fields: [
      { key: 'title', type: 'text', max: 200, required: true, label: 'content.fields.title' },
      { key: 'releaseType', type: 'select', options: RELEASE_TYPES, optionLabel: 'content.types', label: 'content.fields.releaseType' },
      { key: 'releasedOn', type: 'date', required: true, label: 'content.fields.releasedOn', initial: todayJst },
      { key: 'note', type: 'textarea', max: 500, label: 'content.fields.note' },
      { key: 'youtube', type: 'youtube', label: 'content.fields.youtubeOptional', from: (i) => ytUrl(i.youtubeId) },
      { key: 'links', type: 'links' },
      { key: 'status', type: 'status' },
    ],
  },
};

function buildInitialValues(def, item) {
  const out = {};
  for (const f of def.fields) {
    if (f.type === 'status') out[f.key] = item?.status || 'draft';
    else if (f.type === 'links') out[f.key] = item?.links || [];
    else if (f.type === 'select') out[f.key] = item?.[f.key] || f.options[0];
    else out[f.key] = item ? (f.from ? f.from(item) : (item[f.key] ?? '')) : (f.initial ? f.initial() : '');
  }
  return out;
}

function ContentDialog({ name, item, onClose, onSaved }) {
  const { t } = useI18n();
  const { toast, celebrate } = useAdminUi();
  const def = RESOURCES[name];
  const dialogRef = useRef(null);

  const [values, setValues] = useState(() => buildInitialValues(def, item));
  const [titleAuto, setTitleAuto] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) dlg.showModal();
  }, []);

  const runLookup = async (urlVal) => {
    const raw = (urlVal ?? values.youtube ?? '').trim();
    if (!raw) return;
    setLookingUp(true);
    try {
      const info = await api('admin/videos/lookup', { method: 'POST', body: { url: raw } });
      setValues((prev) => {
        if (!prev.title || titleAuto) {
          setTitleAuto(true);
          return { ...prev, title: info.title };
        }
        return prev;
      });
    } catch (err) {
      setFieldErrors((prev) => ({ ...prev, youtube: err.fields?.url || err.code }));
    } finally {
      setLookingUp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError('');
    setSaving(true);
    try {
      const body = {
        ...values,
        links: Array.isArray(values.links) ? values.links.filter((l) => l.url?.trim()) : undefined,
      };
      const res = item
        ? await api(`admin/${name}/${item.id}`, { method: 'PATCH', body })
        : await api(`admin/${name}`, { method: 'POST', body });
      toast(t('common.saved'));
      if (res.item.status === 'published' && !item) celebrate();
      dialogRef.current?.close();
      onSaved();
    } catch (err) {
      if (err.fields) setFieldErrors(err.fields);
      else setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog className="dialog" id="dialog" ref={dialogRef} aria-labelledby="content-dialog-title" onClose={onClose}>
      <form className="dialog__form" method="dialog" noValidate onSubmit={handleSubmit}>
        <h2 className="dialog__title" id="content-dialog-title">
          {t(`content.${name}.${item ? 'edit' : 'add'}`)}
        </h2>
        <div className="dialog__body">
          <div className="form">
            {def.fields.map((f) => {
              const errCodes = fieldErrors[f.key];
              if (f.type === 'status') {
                return (
                  <div key={f.key} className="field" data-field="status">
                    <span className="field__label">{t('content.fields.status')}</span>
                    <div className="segmented" role="radiogroup" aria-label={t('content.fields.status')}>
                      {[['draft', t('content.fields.statusDraft')], ['published', t('content.fields.statusPublished')]].map(([v, label]) => (
                        <label key={v}>
                          <input
                            type="radio"
                            name="status"
                            value={v}
                            checked={values.status === v}
                            onChange={() => setValues((p) => ({ ...p, status: v }))}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              }
              if (f.type === 'links') {
                return (
                  <LinksEditor
                    key={f.key}
                    links={values.links || []}
                    onChange={(next) => setValues((p) => ({ ...p, links: next }))}
                    errorCodes={errCodes}
                  />
                );
              }
              if (f.type === 'select') {
                return (
                  <div key={f.key} className={`field${errCodes ? ' has-error' : ''}`} data-field={f.key}>
                    <label htmlFor={`dlg-${f.key}`}>{t(f.label)}</label>
                    <select
                      id={`dlg-${f.key}`}
                      name={f.key}
                      value={values[f.key] || f.options[0]}
                      onChange={(e) => setValues((p) => ({ ...p, [f.key]: e.target.value }))}
                    >
                      {f.options.map((o) => <option key={o} value={o}>{t(`${f.optionLabel}.${o}`)}</option>)}
                    </select>
                    {errCodes && <p className="field__error">{fieldErrorText(errCodes)}</p>}
                  </div>
                );
              }
              const inputType = { date: 'date', url: 'url', youtube: 'url' }[f.type] || 'text';
              const val = values[f.key] ?? '';
              return (
                <div key={f.key} className={`field${errCodes ? ' has-error' : ''}`} data-field={f.key}>
                  <label htmlFor={`dlg-${f.key}`}>
                    {t(f.label)}
                    {!f.required && <small> ({t('common.optional')})</small>}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea
                      id={`dlg-${f.key}`}
                      name={f.key}
                      maxLength={f.max}
                      required={f.required}
                      rows={4}
                      value={val}
                      onChange={(e) => setValues((p) => ({ ...p, [f.key]: e.target.value }))}
                    />
                  ) : f.type === 'youtube' && f.required ? (
                    <div className="field__row">
                      <input
                        id={`dlg-${f.key}`}
                        name={f.key}
                        type={inputType}
                        maxLength={f.max}
                        required={f.required}
                        value={val}
                        onChange={(e) => setValues((p) => ({ ...p, [f.key]: e.target.value }))}
                        onBlur={(e) => runLookup(e.target.value)}
                      />
                      <button
                        className="btn btn--ghost btn--sm"
                        type="button"
                        disabled={lookingUp}
                        onClick={() => runLookup()}
                      >
                        <AdminIcon name="sparkles" /> {t('content.fields.lookup')}
                      </button>
                    </div>
                  ) : (
                    <input
                      id={`dlg-${f.key}`}
                      name={f.key}
                      type={inputType}
                      maxLength={f.max}
                      required={f.required}
                      value={val}
                      onChange={(e) => {
                        if (f.key === 'title') setTitleAuto(false);
                        setValues((p) => ({ ...p, [f.key]: e.target.value }));
                      }}
                    />
                  )}
                  {f.help && <p className="field__help">{t(f.help)}</p>}
                  {f.max && f.type === 'textarea' && (
                    <span className="field__count">{t('content.chars', { n: val.length, max: f.max })}</span>
                  )}
                  {errCodes && <p className="field__error">{fieldErrorText(errCodes)}</p>}
                </div>
              );
            })}
            {formError && <p className="form-error" role="alert">{formError}</p>}
          </div>
        </div>
        <div className="dialog__actions">
          <button className="btn btn--ghost" type="button" value="cancel" onClick={onClose} disabled={saving}>
            {t('common.cancel')}
          </button>
          <button className="btn btn--primary" type="submit" disabled={saving}>
            {saving ? t('common.saving') : t('common.save')}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function ContentPage({ name }) {
  const { t } = useI18n();
  const { toast, confirmAction } = useAdminUi();
  const def = RESOURCES[name];

  const [filter, setFilter] = useState('');
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errMsg, setErrMsg] = useState('');
  const [editing, setEditing] = useState(null); // null | { item }

  const load = useCallback(async (append = false, nextCursor = null) => {
    if (!append) setStatus('loading');
    try {
      const qs = new URLSearchParams({ limit: '30' });
      if (filter) qs.set('status', filter);
      if (append && nextCursor) qs.set('cursor', nextCursor);
      const page = await api(`admin/${name}?${qs}`);
      setItems((prev) => (append ? [...prev, ...page.items] : page.items));
      setCursor(page.nextCursor);
      setStatus('ready');
    } catch (err) {
      if (append) toast(errorText(err), 'error');
      else {
        setErrMsg(errorText(err));
        setStatus('error');
      }
    }
  }, [name, filter, toast]);

  useEffect(() => {
    setItems([]);
    setCursor(null);
    load(false);
  }, [name, filter, load]);

  const togglePublish = async (item) => {
    try {
      await api(`admin/${name}/${item.id}`, {
        method: 'PATCH',
        body: { status: item.status === 'published' ? 'draft' : 'published' },
      });
      toast(t('common.saved'));
      load(false);
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const archiveItem = async (item) => {
    const { ok, reason } = await confirmAction({
      title: t('common.archive'),
      message: t('content.archiveConfirm', { label: def.title(item).slice(0, 80) }),
      confirmLabel: t('common.archive'),
      danger: true,
      withReason: true,
    });
    if (!ok) return;
    try {
      await api(`admin/${name}/${item.id}`, { method: 'DELETE', body: { reason } });
      toast(t('content.archived'));
      load(false);
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  return (
    <div className="view__page">
      <PageHead
        titleKey={`content.${name}.title`}
        hintKey={`content.${name}.hint`}
        actions={(
          <button className="btn btn--primary" type="button" onClick={() => setEditing({ item: null })}>
            <AdminIcon name="plus" /> {t(`content.${name}.add`)}
          </button>
        )}
      />

      <div className="toolbar">
        <div className="segmented" role="radiogroup" aria-label={t('common.status')}>
          {[['', 'common.all'], ['published', 'common.published'], ['draft', 'common.draft']].map(([v, k]) => (
            <label key={v || 'all'}>
              <input
                type="radio"
                name="status-filter"
                value={v}
                checked={filter === v}
                onChange={() => setFilter(v)}
              />
              <span>{t(k)}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="items">
        {status === 'loading' && [0, 1, 2].map((i) => (
          <div key={i} className="skeleton" style={{ height: '76px' }} aria-hidden="true" />
        ))}
        {status === 'error' && (
          <StateBox
            text={errMsg}
            kind="error"
            action={<button className="btn btn--ghost btn--sm" type="button" onClick={() => load(false)}>{t('common.retry')}</button>}
          />
        )}
        {status === 'ready' && !items.length && <StateBox text={t('common.empty')} />}
        {status === 'ready' && items.map((item) => {
          const thumb = def.thumb?.(item);
          return (
            <article key={item.id} className={item.status === 'draft' ? 'item item--draft' : 'item'}>
              {thumb ? (
                <img className="item__thumb" src={thumb} alt="" loading="lazy" />
              ) : (
                <span className="item__icon"><AdminIcon name={def.icon} /></span>
              )}
              <div className="item__main">
                <p className="item__title">{def.title(item)}</p>
                <p className="item__meta">
                  <span className="item__date">{formatDate(def.date(item))}</span>
                  <StatusPill status={item.status} />
                </p>
                {def.text && <p className="item__text">{def.text(item, t)}</p>}
              </div>
              <div className="item__actions">
                <button className="btn btn--ghost btn--sm" type="button" onClick={() => setEditing({ item })}>
                  <AdminIcon name="pencil" /> {t('common.edit')}
                </button>
                <button className="btn btn--ghost btn--sm" type="button" onClick={() => togglePublish(item)}>
                  <AdminIcon name={item.status === 'published' ? 'eye-off' : 'eye'} />{' '}
                  {t(item.status === 'published' ? 'common.unpublish' : 'common.publish')}
                </button>
                <button className="btn btn--danger-ghost btn--sm" type="button" onClick={() => archiveItem(item)}>
                  <AdminIcon name="archive" /> {t('common.archive')}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="more">
        {cursor && (
          <button className="btn btn--ghost" type="button" onClick={() => load(true, cursor)}>
            {t('common.loadMore')}
          </button>
        )}
      </div>

      {editing && (
        <ContentDialog
          key={editing.item?.id ?? 'new'}
          name={name}
          item={editing.item}
          onClose={() => setEditing(null)}
          onSaved={() => load(false)}
        />
      )}
    </div>
  );
}
