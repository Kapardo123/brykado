"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Play, X } from "lucide-react";
import type { ListingMedia } from "@/lib/types";

export function ListingGallery({
  media,
  title,
}: {
  media: ListingMedia[];
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!media.length) {
    return (
      <div className="gallery-main">
        <div className="gallery-empty">Brak zdjęć</div>
      </div>
    );
  }

  const current = media[Math.min(index, media.length - 1)];
  const main = media[0];

  function move(direction: number) {
    setIndex((value) => (value + direction + media.length) % media.length);
  }

  return (
    <>
      <div className="listing-gallery">
        <div className="gallery-main">
          {main.kind === "video" ? (
            <video src={main.url} controls preload="metadata" aria-label={`${title} — film`} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={main.url} alt={`${title} — zdjęcie 1`} fetchPriority="high" />
          )}
          <button
            type="button"
            className="gallery-main-open"
            onClick={() => {
              setIndex(0);
              setOpen(true);
            }}
            aria-label="Powiększ galerię"
          />
          <button
            type="button"
            className="icon-button gallery-expand"
            onClick={() => {
              setIndex(0);
              setOpen(true);
            }}
            aria-label="Otwórz galerię pełnoekranową"
          >
            <Expand size={17} />
          </button>
          <span className="gallery-count">1 / {media.length}</span>
        </div>
        {media.length > 1 ? (
          <div className="gallery-thumbs" aria-label="Miniatury zdjęć">
            {media.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                className={`gallery-thumb${itemIndex === 0 ? " active" : ""}`}
                onClick={() => {
                  setIndex(itemIndex);
                  setOpen(true);
                }}
                aria-label={`Otwórz ${item.kind === "video" ? "film" : "zdjęcie"} ${itemIndex + 1}`}
              >
                {item.kind === "video" ? (
                  <span className="gallery-thumb-video"><Play size={16} /> Film</span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt="" loading="lazy" />
                )}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {open ? (
        <dialog
          ref={dialogRef}
          className="gallery-dialog"
          onCancel={() => setOpen(false)}
          onClick={(event) => {
            if (event.target === dialogRef.current) setOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") move(-1);
            if (event.key === "ArrowRight") move(1);
          }}
        >
          <div className="gallery-viewer">
            <div className="gallery-viewer-head">
              <span>
                {title} · {index + 1} / {media.length}
              </span>
              <button
                type="button"
                className="icon-button"
                onClick={() => setOpen(false)}
                aria-label="Zamknij galerię"
              >
                <X size={19} />
              </button>
            </div>
            <div className="gallery-viewer-stage">
              {media.length > 1 ? (
                <button type="button" className="gallery-viewer-arrow prev" onClick={() => move(-1)} aria-label="Poprzednie">
                  <ChevronLeft size={21} />
                </button>
              ) : null}
              {current.kind === "video" ? (
                <video key={current.id} src={current.url} controls autoPlay playsInline />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={current.id} src={current.url} alt={`${title} — zdjęcie ${index + 1}`} />
              )}
              {media.length > 1 ? (
                <button type="button" className="gallery-viewer-arrow next" onClick={() => move(1)} aria-label="Następne">
                  <ChevronRight size={21} />
                </button>
              ) : null}
            </div>
            <div className="gallery-viewer-thumbs">
              {media.map((item, itemIndex) => (
                <button
                  key={item.id}
                  type="button"
                  className={itemIndex === index ? "active" : ""}
                  onClick={() => setIndex(itemIndex)}
                  aria-label={`Pokaż ${itemIndex + 1}`}
                >
                  {item.kind === "video" ? (
                    <span className="gallery-thumb-video"><Play size={16} /></span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.url} alt="" loading="lazy" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
