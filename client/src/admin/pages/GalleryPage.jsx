import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { useAdminUi } from '../context/AdminUiContext.jsx';
import { ApiError, api, errorText, fieldErrorText } from '../lib/api.js';
import { AdminIcon, PageHead, StateBox, StatusPill } from '../components/AdminIcon.jsx';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;
const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/heic,image/heif,.heic,.heif';
const thumbUrl = (url) => url.replace('/upload/', '/upload/f_auto,q_auto,c_fill,g_auto,w_360,h_360/');

async function prepareFile(file) {
  let bitmap = null;
  try { bitmap = await createImageBitmap(file); } catch { /* e.g. HEIC */ }
  if (!bitmap) {
    if (file.size > MAX_BYTES) throw new Error('heicTooBig');
    return { file, shrunk: false };
  }
  const pixels = bitmap.width * bitmap.height;
  if (file.size <= MAX_BYTES && pixels <= MAX_PIXELS) {
    bitmap.close();
    return { file, shrunk: false };
  }
  let scale = Math.min(1, Math.sqrt(MAX_PIXELS / pixels) * 0.98);
  let quality = 0.92;
  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', quality));
    if (blob && blob.size <= MAX_BYTES) {
      bitmap.close();
      return {
        file: new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' }),
        shrunk: true,
      };
    }
    quality = Math.max(0.7, quality - 0.08);
    scale *= 0.85;
  }
  bitmap.close();
  throw new Error('tooBig');
}

function uploadToCloudinary(sig, file, onProgress, netErrMsg) {
  return new Promise((resolve, reject) => {
    const data = new FormData();
    data.append('file', file);
    data.append('api_key', sig.apiKey);
    data.append('timestamp', sig.timestamp);
    data.append('signature', sig.signature);
    data.append('folder', sig.folder);
    data.append('upload_preset', sig.upload_preset);
    data.append('tags', sig.tags);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', sig.uploadUrl);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let json = null;
      try { json = JSON.parse(xhr.responseText); } catch { /* ignore */ }
      if (xhr.status >= 200 && xhr.status < 300 && json) resolve(json);
      else reject(new ApiError(xhr.status, 'UPLOAD_REJECTED', json?.error?.message || 'Upload failed'));
    };
    xhr.onerror = () => reject(new ApiError(0, 'NETWORK', netErrMsg));
    xhr.send(data);
  });
}

function EditCreditDialog({ img, onClose, onSaved }) {
  const { t } = useI18n();
  const { toast } = useAdminUi();
  const dlgRef = useRef(null);
  const [authorName, setAuthorName] = useState(img.authorName || '');
  const [sourceUrl, setSourceUrl] = useState(img.sourceUrl || '');
  const [status, setStatus] = useState(img.status || 'published');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (dlgRef.current && !dlgRef.current.open) dlgRef.current.showModal();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setSaving(true);
    try {
      await api(`admin/gallery/${img.id}`, {
        method: 'PATCH',
        body: { authorName, sourceUrl, status },
      });
      toast(t('common.saved'));
      dlgRef.current?.close();
      onSaved();
    } catch (err) {
      if (err.fields) setFieldErrors(err.fields);
      else toast(errorText(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog className="dialog" id="dialog" ref={dlgRef} aria-labelledby="credit-dialog-title" onClose={onClose}>
      <form className="dialog__form" method="dialog" noValidate onSubmit={handleSubmit}>
        <h2 className="dialog__title" id="credit-dialog-title">{t('gallery.editCredit')}</h2>
        <div className="dialog__body">
          <div className="form">
            <div className={`field${fieldErrors.authorName ? ' has-error' : ''}`}>
              <label htmlFor="edit-author">{t('gallery.author')}</label>
              <input
                id="edit-author"
                maxLength={100}
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
              />
              {fieldErrors.authorName && <p className="field__error">{fieldErrorText(fieldErrors.authorName)}</p>}
            </div>
            <div className={`field${fieldErrors.sourceUrl ? ' has-error' : ''}`}>
              <label htmlFor="edit-source">
                {t('gallery.source')} <small>({t('common.optional')})</small>
              </label>
              <input
                id="edit-source"
                type="url"
                maxLength={2000}
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
              {fieldErrors.sourceUrl && <p className="field__error">{fieldErrorText(fieldErrors.sourceUrl)}</p>}
            </div>
            <div className="field">
              <span className="field__label">{t('content.fields.status')}</span>
              <div className="segmented" role="radiogroup" aria-label={t('content.fields.status')}>
                {[['draft', t('content.fields.statusDraft')], ['published', t('content.fields.statusPublished')]].map(([v, label]) => (
                  <label key={v}>
                    <input
                      type="radio"
                      name="gallery-status"
                      value={v}
                      checked={status === v}
                      onChange={() => setStatus(v)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="dialog__actions">
          <button className="btn btn--ghost" type="button" value="cancel" onClick={onClose} disabled={saving}>{t('common.cancel')}</button>
          <button className="btn btn--primary" type="submit" disabled={saving}>{t('common.save')}</button>
        </div>
      </form>
    </dialog>
  );
}

let queueUid = 0;

export function GalleryPage() {
  const { t } = useI18n();
  const { toast, confirmAction } = useAdminUi();
  const [queue, setQueue] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errMsg, setErrMsg] = useState('');
  const [editingImg, setEditingImg] = useState(null);

  const loadGrid = useCallback(async (append = false, nextCursor = null) => {
    if (!append) setStatus('loading');
    try {
      const qs = new URLSearchParams({ limit: '30' });
      if (append && nextCursor) qs.set('cursor', nextCursor);
      const page = await api(`admin/gallery?${qs}`);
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
  }, [toast]);

  useEffect(() => {
    loadGrid(false);
  }, [loadGrid]);

  const addFiles = (files) => {
    const next = [...files].map((file) => ({
      uid: ++queueUid,
      file,
      previewUrl: URL.createObjectURL(file),
      authorName: '',
      sourceUrl: '',
      progress: 0,
      statusText: '',
      busy: false,
      fieldErrors: {},
    }));
    setQueue((prev) => [...prev, ...next]);
  };

  const patchQueue = (uid, patch) => {
    setQueue((prev) => prev.map((q) => (q.uid === uid ? { ...q, ...patch } : q)));
  };

  const removeQueue = (uid) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.uid === uid);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((q) => q.uid !== uid);
    });
  };

  const uploadOne = async (entry) => {
    const authorName = entry.authorName.trim();
    const sourceUrl = entry.sourceUrl.trim();
    if (!authorName) {
      patchQueue(entry.uid, { fieldErrors: { authorName: 'required' } });
      return false;
    }
    patchQueue(entry.uid, { busy: true, fieldErrors: {}, statusText: '' });
    try {
      const prepared = await prepareFile(entry.file);
      if (prepared.shrunk) patchQueue(entry.uid, { statusText: t('gallery.shrunk') });
      const sig = await api('admin/gallery/sign', { method: 'POST' });
      const up = await uploadToCloudinary(
        sig,
        prepared.file,
        (p) => patchQueue(entry.uid, { progress: p, statusText: t('gallery.uploading', { p }) }),
        t('common.networkError'),
      );
      await api('admin/gallery', {
        method: 'POST',
        body: {
          publicId: up.public_id,
          version: up.version,
          signature: up.signature,
          authorName,
          sourceUrl,
          status: 'published',
        },
      });
      patchQueue(entry.uid, { statusText: t('gallery.uploaded') });
      toast(t('gallery.uploaded'));
      setTimeout(() => removeQueue(entry.uid), 800);
      loadGrid(false);
      return true;
    } catch (err) {
      if (err.message === 'heicTooBig' || err.message === 'tooBig') {
        patchQueue(entry.uid, { busy: false, statusText: t('gallery.heicTooBig') });
      } else if (err.fields) {
        patchQueue(entry.uid, { busy: false, fieldErrors: err.fields });
      } else {
        patchQueue(entry.uid, { busy: false, statusText: errorText(err) });
      }
      return false;
    }
  };

  const uploadAll = async () => {
    for (const q of queue) {
      await uploadOne(q);
    }
  };

  const removeImage = async (img) => {
    const { ok } = await confirmAction({
      title: t('common.delete'),
      message: t('gallery.deleteConfirm'),
      confirmLabel: t('common.delete'),
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`admin/gallery/${img.id}`, { method: 'DELETE' });
      toast(t('gallery.deleted'));
      loadGrid(false);
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  return (
    <div className="view__page">
      <PageHead
        titleKey="gallery.title"
        hintKey="gallery.hint"
        actions={(
          <button className="btn btn--primary" type="button" hidden={queue.length < 2} onClick={uploadAll}>
            <AdminIcon name="upload" /> {t('gallery.uploadAll')}
          </button>
        )}
      />

      <label
        className={`dropzone${dragging ? ' is-over' : ''}`}
        htmlFor="gallery-files"
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dropped = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/') || /\.hei[cf]$/i.test(f.name));
          addFiles(dropped);
        }}
      >
        <AdminIcon name="image-plus" />
        <p>{t('gallery.drop')} <strong>{t('gallery.choose')}</strong></p>
        <p className="field__help">{t('gallery.formats')}</p>
        <input
          id="gallery-files"
          type="file"
          accept={ACCEPT}
          multiple
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
      </label>

      <div className="upload-queue">
        {queue.map((entry) => (
          <div key={entry.uid} className="upload-item">
            <img alt="" src={entry.previewUrl} />
            <div className="upload-item__fields">
              <div className={`field${entry.fieldErrors.authorName ? ' has-error' : ''}`}>
                <label htmlFor={`up-author-${entry.uid}`}>{t('gallery.author')}</label>
                <input
                  id={`up-author-${entry.uid}`}
                  maxLength={100}
                  required
                  value={entry.authorName}
                  onChange={(e) => patchQueue(entry.uid, { authorName: e.target.value })}
                />
                {entry.fieldErrors.authorName && (
                  <p className="field__error">{fieldErrorText(entry.fieldErrors.authorName)}</p>
                )}
              </div>
              <div className={`field${entry.fieldErrors.sourceUrl ? ' has-error' : ''}`}>
                <label htmlFor={`up-source-${entry.uid}`}>
                  {t('gallery.source')} <small>({t('common.optional')})</small>
                </label>
                <input
                  id={`up-source-${entry.uid}`}
                  type="url"
                  maxLength={2000}
                  value={entry.sourceUrl}
                  onChange={(e) => patchQueue(entry.uid, { sourceUrl: e.target.value })}
                />
                {entry.fieldErrors.sourceUrl && (
                  <p className="field__error">{fieldErrorText(entry.fieldErrors.sourceUrl)}</p>
                )}
              </div>
            </div>
            <div className="upload-item__foot">
              <button
                className="btn btn--primary btn--sm"
                type="button"
                disabled={entry.busy}
                onClick={() => uploadOne(entry)}
              >
                <AdminIcon name="upload" /> {t('gallery.upload')}
              </button>
              <button
                className="btn btn--ghost btn--sm"
                type="button"
                disabled={entry.busy}
                onClick={() => removeQueue(entry.uid)}
              >
                {t('gallery.remove')}
              </button>
              <div className="progress" aria-hidden="true">
                <span style={{ width: `${entry.progress}%` }} />
              </div>
              <span className="field__help">{entry.statusText}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="gallery-grid">
        {status === 'error' && (
          <StateBox
            text={errMsg}
            kind="error"
            action={<button className="btn btn--ghost btn--sm" type="button" onClick={() => loadGrid(false)}>{t('common.retry')}</button>}
          />
        )}
        {status === 'ready' && !items.length && <StateBox text={t('common.empty')} />}
        {status === 'ready' && items.map((img) => {
          let host = '';
          if (img.sourceUrl) {
            try { host = new URL(img.sourceUrl).hostname; } catch { host = img.sourceUrl; }
          }
          return (
            <article key={img.id} className="gallery-card">
              <img src={thumbUrl(img.url)} alt="" loading="lazy" width={360} height={360} />
              <div className="gallery-card__body">
                <strong>{img.authorName}</strong>
                {host && <a href={img.sourceUrl} target="_blank" rel="noopener noreferrer">{host}</a>}
                <StatusPill status={img.status} />
                <div className="gallery-card__actions">
                  <button className="btn btn--ghost btn--sm" type="button" onClick={() => setEditingImg(img)}>
                    <AdminIcon name="pencil" /> {t('gallery.editCredit')}
                  </button>
                  <button className="btn btn--danger-ghost btn--sm" type="button" onClick={() => removeImage(img)}>
                    <AdminIcon name="trash-2" /> {t('common.delete')}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="more">
        {cursor && (
          <button className="btn btn--ghost" type="button" onClick={() => loadGrid(true, cursor)}>
            {t('common.loadMore')}
          </button>
        )}
      </div>

      {editingImg && (
        <EditCreditDialog
          key={editingImg.id}
          img={editingImg}
          onClose={() => setEditingImg(null)}
          onSaved={() => loadGrid(false)}
        />
      )}
    </div>
  );
}
