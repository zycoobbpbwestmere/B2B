import React, { useEffect, useState } from 'react';
import { getPageMedia } from '../../lib/contentAdmin';

/**
 * Page-specific image gallery.
 * Images are managed in the admin panel under Content → Page Images.
 * Renders nothing when the page has no active images.
 */
export default function PageGallery({
  page,
  eyebrow = '',
  title = '',
  description = '',
  aspect = 'aspect-[4/5]',
  background = 'bg-ivory',
}) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let alive = true;
    getPageMedia(page)
      .then((rows) => { if (alive) setItems(rows); })
      .catch(() => { if (alive) setItems([]); });
    return () => { alive = false; };
  }, [page]);

  if (!items.length) return null;

  return (
    <section className={`${background} border-y border-border py-16 lg:py-24`}>
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        {(eyebrow || title || description) && (
          <div className="mb-10 max-w-2xl">
            {eyebrow && (
              <p className="text-[9px] font-mono uppercase tracking-[0.3em] text-leather mb-3">{eyebrow}</p>
            )}
            {title && (
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-ink leading-tight">{title}</h2>
            )}
            {description && (
              <p className="mt-3 text-sm text-muted font-light leading-relaxed">{description}</p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {items.map((m) => (
            <figure key={m.id} className="group relative overflow-hidden border border-border bg-card">
              <div className={`${aspect} overflow-hidden bg-ivory`}>
                <img
                  src={m.image}
                  alt={m.title || 'Zycoon'}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              {m.title && (
                <>
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/70 to-transparent pointer-events-none" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-3">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-ivory/90">{m.title}</p>
                  </figcaption>
                </>
              )}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
