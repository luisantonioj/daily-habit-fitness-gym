"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { ContentPayload } from "@/lib/ops/content-validation";

const MOBILE_VIDEO = "/videos/daily-habit-video-mobile.mp4";
const DESKTOP_VIDEO = "/videos/daily-habit-video-web.mp4";
const DEFAULT_DESKTOP_VIDEO = { src: DESKTOP_VIDEO, alt: "" };
const DEFAULT_MOBILE_VIDEO = { src: MOBILE_VIDEO, alt: "" };
type HeroMedia = Pick<ContentPayload<"hero">, "desktopVideo" | "mobileVideo" | "poster">;
type ImageFallback = { src: string; alt: string; width?: number; height?: number };

export function HeroSection({ media, fallbackImage }: { media?: HeroMedia; fallbackImage?: ImageFallback }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showBrandBar, setShowBrandBar] = useState(true);
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const desktopVideo = media ? media.desktopVideo : DEFAULT_DESKTOP_VIDEO;
  const mobileVideo = media ? media.mobileVideo : DEFAULT_MOBILE_VIDEO;
  const selectedVideo = isDesktop === null ? null : isDesktop ? desktopVideo : mobileVideo ?? desktopVideo;
  const poster = media?.poster ?? fallbackImage ?? { src: "/community/810246539_122145355755037327_895268919420147989_n.jpg", alt: "Daily Habit community members training together" };

  useEffect(() => {
    const viewport = window.matchMedia("(min-width: 640px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const setViewport = () => setIsDesktop(viewport.matches);
    const setMotion = () => setReducedMotion(motion.matches);
    setViewport(); setMotion();
    viewport.addEventListener("change", setViewport);
    motion.addEventListener("change", setMotion);
    return () => { viewport.removeEventListener("change", setViewport); motion.removeEventListener("change", setMotion); };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selectedVideo || reducedMotion) return;
    setFailed(false);
    video.src = selectedVideo.src;
    video.load();
    void video.play().then(() => { setPlaying(true); setFailed(false); }).catch(() => { setPlaying(false); setFailed(true); });
  }, [selectedVideo, reducedMotion]);

  useEffect(() => {
    const updateBrandBar = () => setShowBrandBar(window.scrollY <= 24);
    updateBrandBar();
    window.addEventListener("scroll", updateBrandBar, { passive: true });
    window.addEventListener("pageshow", updateBrandBar);
    window.addEventListener("popstate", updateBrandBar);
    window.addEventListener("hashchange", updateBrandBar);
    return () => {
      window.removeEventListener("scroll", updateBrandBar);
      window.removeEventListener("pageshow", updateBrandBar);
      window.removeEventListener("popstate", updateBrandBar);
      window.removeEventListener("hashchange", updateBrandBar);
    };
  }, []);

  return (
    <section className="stitch-hero" id="top" aria-labelledby="hero-title">
      <h1 className="sr-only" id="hero-title">Daily Habit Fitness Gym</h1>
      <div className={`stitch-hero-brandbar${showBrandBar ? " is-visible" : ""}`} aria-hidden={!showBrandBar} inert={!showBrandBar}>
        <a className="stitch-hero-brand" href="#top" aria-label="Daily Habit Fitness Gym home">
          <Image src="/brand/daily-habit-mark.png" alt="" width={1080} height={1080} priority />
          <span>Daily Habit</span>
        </a>
        <a className="stitch-hero-cta" href="#register">Get Started<span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span></a>
      </div>
      <Image className="stitch-hero-fallback" src={poster.src} alt="" fill priority sizes="100vw" unoptimized />
      {selectedVideo && reducedMotion !== true && <video
        ref={videoRef}
        className={`stitch-hero-video${failed ? " is-failed" : ""}`}
        aria-hidden="true"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onCanPlay={() => { setFailed(false); setPlaying(true); }}
        onError={() => { setFailed(true); setPlaying(false); }}
      />}
      {selectedVideo && playing && !failed ? <span className="sr-only" role="status">Hero video playing</span> : null}
      <a className="dh-scroll-cue" href="#benefits" aria-label="Scroll to the next section">
        <span className="material-symbols-outlined" aria-hidden="true">keyboard_arrow_down</span>
      </a>
    </section>
  );
}
