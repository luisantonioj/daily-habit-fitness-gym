"use client";

import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";
import { communityPhotos as bundledPhotos } from "@/content/community-photos";

export type GalleryPhoto = { id?: string; src: string; width?: number; height?: number; alt: string; caption?: string };
const defaultPhotos: readonly GalleryPhoto[] = bundledPhotos;

export function CommunityGallery({ photos = defaultPhotos }: { photos?: readonly GalleryPhoto[] }) {
  const [paging, setPaging] = useState({ start: 0, size: 8 });
  const [selected, setSelected] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const closeViewer = () => {
    setSelected(null);
    const target = trigger.current?.isConnected ? trigger.current : gallery.current?.querySelector<HTMLButtonElement>(".community-gallery-thumbnail");
    target?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const viewport = window.matchMedia("(max-width: 900px)");
    const update = () => setPaging(({ start }) => {
      const size = viewport.matches ? 4 : 8;
      return { start: Math.floor(start / size) * size, size };
    });
    update();
    viewport.addEventListener("change", update);
    return () => viewport.removeEventListener("change", update);
  }, []);
  const page = Math.floor(paging.start / paging.size);
  const pages = Math.ceil(photos.length / paging.size);
  const movePage = (direction: number) => setPaging(({ size }) => ({
    size, start: ((page + direction + pages) % pages) * size,
  }));
  if (!photos.length) return null;

  return (
    <div ref={gallery} className="community-gallery" role="region" aria-label="Gym photo gallery">
      <div className="community-gallery-grid">
        {Array.from({ length: paging.size }, (_, index) => {
          const photo = photos[paging.start + index];
          if (!photo) return <span className="community-gallery-placeholder" key={`placeholder-${index}`} aria-hidden="true" />;
          const absoluteIndex = paging.start + index;
          const photoName = photo.caption || photo.alt;
          return <button type="button" className="community-gallery-thumbnail" key={photo.id ?? photo.src} onClick={(event) => { trigger.current = event.currentTarget; setSelected(absoluteIndex); }} aria-label={`View photo ${absoluteIndex + 1}: ${photoName}`} aria-haspopup="dialog">
            <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 900px) 45vw, 25vw" unoptimized />
          </button>;
        })}
      </div>
      <div className="community-gallery-controls">
        <button type="button" onClick={() => movePage(-1)} aria-label="Previous gallery page">←</button>
        <span role="status">Page {page + 1} of {pages}</span>
        <button type="button" onClick={() => movePage(1)} aria-label="Next gallery page">→</button>
      </div>
      {selected !== null && photos[selected] ? <PhotoViewer photos={photos} initialIndex={selected} onClose={closeViewer} /> : null}
    </div>
  );
}

function PhotoViewer({ photos, initialIndex, onClose }: { photos: readonly GalleryPhoto[]; initialIndex: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(initialIndex);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const photo = photos[index];
  const move = (direction: number) => {
    setStatus("loading");
    setIndex((current) => (current + direction + photos.length) % photos.length);
  };
  useEffect(() => {
    const element = dialog.current!;
    const overflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  const dismiss = () => {
    dialog.current?.close();
    onClose();
  };
  return (
    <dialog ref={dialog} className="community-photo-viewer" aria-label="Gym photo viewer"
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
      onKeyDown={(event) => {
        if (event.key === "Tab") {
          const focusable = [...(dialog.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [])];
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault(); move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <div className="community-viewer-toolbar">
        <span aria-live="polite" aria-atomic="true">Photo {index + 1} of {photos.length}</span>
        <a href={photo.src} target="_blank" rel="noopener noreferrer">Open original<span className="sr-only"> (new tab)</span></a>
        <button type="button" onClick={dismiss} autoFocus aria-label="Close photo viewer">✕</button>
      </div>
      <div className="community-viewer-stage" onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
        <Image key={photo.src} src={photo.src} alt={photo.alt} width={photo.width || 1600} height={photo.height || 1200}
          unoptimized className="community-viewer-image" onLoad={() => setStatus("loaded")} onError={() => setStatus("error")}
          style={{ visibility: status === "loaded" ? "visible" : "hidden" }} />
        {status !== "loaded" && <p className="community-viewer-message" role="status">{status === "error" ? "This photo could not load. Try another photo or open the original." : "Loading photo…"}</p>}
      </div>
      {photo.caption ? <p className="community-viewer-caption">{photo.caption}</p> : null}
      <div className="community-viewer-navigation">
        <button type="button" onClick={() => move(-1)} aria-label="Previous photo">←</button>
        <button type="button" onClick={() => move(1)} aria-label="Next photo">→</button>
      </div>
    </dialog>
  );
}
