import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useI18n } from '../../shared/i18n.jsx';
import { cloudinaryUrl } from '../lib/format.js';
import { isCalm } from '../lib/motionPrefs.js';
import { lockScroll, unlockScroll } from '../lib/scroll.js';
import { CloverSprite, Icon } from './CloverSprite.jsx';
import { StateNote } from './StateNote.jsx';

function columnCountFor(width) {
  if (width >= 1100) return 5;
  if (width >= 820) return 4;
  if (width >= 520) return 3;
  return 2;
}

export function GallerySection({ items, status, done, onLoadMore, onRetry }) {
  const { t } = useI18n();
  const masonryRef = useRef(null);
  const sentinelRef = useRef(null);
  const dialogRef = useRef(null);
  const imgRef = useRef(null);
  const [colCount, setColCount] = useState(5);
  const [currentIdx, setCurrentIdx] = useState(-1);

  useEffect(() => {
    const box = masonryRef.current;
    if (!box) return undefined;
    const syncCols = () => {
      const n = columnCountFor(box.clientWidth);
      setColCount((prev) => (prev === n ? prev : n));
    };
    syncCols();
    const ro = new ResizeObserver(syncCols);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onLoadMore();
      },
      { rootMargin: '0px 0px 600px 0px' },
    );
    io.observe(sentinel);
    return () => io.disconnect();
  }, [onLoadMore]);

  const columns = useMemo(() => {
    const cols = Array.from({ length: colCount }, () => []);
    const heights = new Array(colCount).fill(0);
    items.forEach((img, index) => {
      const col = heights.indexOf(Math.min(...heights));
      cols[col].push({ img, index });
      const ratio = img.width ? img.height / img.width : 1;
      heights[col] += ratio;
    });
    return cols;
  }, [items, colCount]);

  const openLightbox = useCallback((index, tileEl) => {
    const dlg = dialogRef.current;
    const pic = imgRef.current;
    if (!dlg || !pic) return;
    if (dlg.open) {
      setCurrentIdx(index);
      return;
    }

    const thumb = tileEl?.querySelector('img');
    const showModalPlain = () => {
      dlg.classList.remove('no-anim');
      flushSync(() => setCurrentIdx(index));
      lockScroll();
      dlg.showModal();
    };

    if (!document.startViewTransition || isCalm() || !thumb) {
      showModalPlain();
      return;
    }

    thumb.style.viewTransitionName = 'artwork';
    const vt = document.startViewTransition(async () => {
      thumb.style.viewTransitionName = '';
      pic.style.viewTransitionName = 'artwork';
      dlg.classList.add('no-anim');
      flushSync(() => setCurrentIdx(index));
      lockScroll();
      dlg.showModal();
      await pic.decode().catch(() => {});
    });
    vt.finished.finally(() => {
      pic.style.viewTransitionName = '';
      dlg.classList.remove('no-anim');
    });
  }, []);

  const stepLightbox = useCallback((delta) => {
    if (!items.length) return;
    setCurrentIdx((prev) => {
      const next = (prev + delta + items.length) % items.length;
      if (next >= items.length - 3) onLoadMore();
      return next;
    });
  }, [items.length, onLoadMore]);

  const currentItem = currentIdx >= 0 ? items[currentIdx] : null;

  return (
    <section
      className="scene"
      id="gallery"
      data-section="gallery"
      data-art="gallery"
      data-accent="gallery"
      aria-labelledby="gallery-title"
    >
      <div className="scrim scrim--soft" aria-hidden="true" />
      <span className="bg-word" aria-hidden="true" style={{ left: '2%', top: '6%' }}>FAN ART</span>
      <div className="scene__inner">
        <header className="sec-title reveal">
          <span className="sec-title__num"><small>NO.</small>04</span>
          <h2 className="sec-title__en" id="gallery-title">
            <span data-title-text="">{t('gallery.heading')}</span>{' '}
            <CloverSprite symbol="cl-leaf" className="cl cl--mint" />
          </h2>
          <p className="sec-title__ja" lang="ja">ファンアート</p>
          <span className="sec-title__line" aria-hidden="true" />
        </header>

        <p className="gallery-note reveal">
          <span className="bubble">{t('gallery.thanks')}</span>
          <span className="paper board-note">{t('gallery.note')}</span>
        </p>

        <div className="masonry" id="masonry" ref={masonryRef} data-state={status}>
          {status === 'error' && <StateNote kind="error" onRetry={onRetry} />}
          {status === 'ready' && !items.length && <StateNote kind="empty" textKey="gallery.empty" />}
          {items.length > 0 && columns.map((col, colIdx) => (
            <div key={colIdx} className="masonry__col">
              {col.map(({ img, index }) => (
                <button
                  key={img.id}
                  className="tile lean reveal"
                  type="button"
                  aria-label={t('gallery.alt', { name: img.authorName })}
                  data-track="gallery_open"
                  data-track-type="gallery"
                  data-track-id={img.id}
                  onClick={(e) => openLightbox(index, e.currentTarget)}
                >
                  <img
                    src={cloudinaryUrl(img.url, 600)}
                    srcSet={`${cloudinaryUrl(img.url, 400)} 400w, ${cloudinaryUrl(img.url, 800)} 800w`}
                    sizes="(min-width: 1250px) 20vw, (min-width: 1000px) 24vw, (min-width: 700px) 32vw, 48vw"
                    alt=""
                    width={img.width}
                    height={img.height}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="tile__credit">{t('gallery.by', { name: img.authorName })}</span>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="gallery-sentinel" id="gallery-sentinel" ref={sentinelRef} aria-hidden="true" />
        <div className="gallery-more">
          <button
            className="btn btn--ghost"
            type="button"
            id="gallery-more"
            hidden={done || status !== 'ready'}
            onClick={onLoadMore}
          >
            {t('gallery.loadMore')}
          </button>
          <p className="sticker sticker--sm" id="gallery-end" hidden={!done || !items.length}>
            {t('gallery.end')}
          </p>
        </div>
      </div>

      <dialog
        className="lightbox"
        id="lightbox"
        ref={dialogRef}
        aria-labelledby="lightbox-caption"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current.close();
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') stepLightbox(-1);
          else if (e.key === 'ArrowRight') stepLightbox(1);
        }}
        onClose={() => unlockScroll()}
      >
        <button
          className="lightbox__close"
          type="button"
          data-lightbox-close=""
          aria-label={t('common.close')}
          onClick={() => dialogRef.current?.close()}
        >
          <Icon name="x" />
        </button>
        <button
          className="lightbox__nav lightbox__nav--prev"
          type="button"
          data-lightbox-prev=""
          aria-label={t('gallery.prev')}
          onClick={() => stepLightbox(-1)}
        >
          <Icon name="chevron-left" />
        </button>
        <figure>
          <img
            id="lightbox-img"
            ref={imgRef}
            src={currentItem ? cloudinaryUrl(currentItem.url, 1600) : undefined}
            alt={currentItem ? t('gallery.alt', { name: currentItem.authorName }) : ''}
          />
          <figcaption className="lightbox__caption" id="lightbox-caption">
            {currentItem && (
              <>
                <span className="lightbox__text">
                  {`${t('gallery.by', { name: currentItem.authorName })} · ${t('gallery.counter', { n: currentIdx + 1, total: items.length })}`}
                </span>
                {currentItem.sourceUrl && (
                  <a
                    className="chip"
                    href={currentItem.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="gallery_credit_click"
                    data-track-type="gallery"
                    data-track-id={currentItem.id}
                  >
                    {`${t('gallery.source')} ↗`}
                  </a>
                )}
              </>
            )}
          </figcaption>
        </figure>
        <button
          className="lightbox__nav lightbox__nav--next"
          type="button"
          data-lightbox-next=""
          aria-label={t('gallery.next')}
          onClick={() => stepLightbox(1)}
        >
          <Icon name="chevron-right" />
        </button>
      </dialog>
    </section>
  );
}
