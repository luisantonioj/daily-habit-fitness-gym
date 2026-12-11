import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeroSection } from "@/components/landing/hero-section";

function mockMediaPreferences(width: number, reducedMotion = false) {
  const viewportListeners = new Set<EventListener>();
  const motionListeners = new Set<EventListener>();
  const viewport = {
    matches: width >= 640,
    media: "(min-width: 640px)", onchange: null,
    addEventListener: vi.fn((_type: string, listener: EventListener) => viewportListeners.add(listener)),
    removeEventListener: vi.fn((_type: string, listener: EventListener) => viewportListeners.delete(listener)),
  } as unknown as MediaQueryList;
  const motion = {
    matches: reducedMotion,
    media: "(prefers-reduced-motion: reduce)", onchange: null,
    addEventListener: vi.fn((_type: string, listener: EventListener) => motionListeners.add(listener)),
    removeEventListener: vi.fn((_type: string, listener: EventListener) => motionListeners.delete(listener)),
  } as unknown as MediaQueryList;
  vi.stubGlobal("matchMedia", (query: string) => query === "(min-width: 640px)" ? viewport : motion);
  return {
    resize(nextWidth: number) {
      Object.defineProperty(viewport, "matches", { configurable: true, value: nextWidth >= 640 });
      act(() => viewportListeners.forEach((listener) => listener(new Event("change"))));
    },
  };
}

const heroMedia = {
  title: "Legacy title", description: "Legacy copy",
  desktopVideo: { src: "/managed-desktop.mp4", alt: "", resourceType: "video" as const },
  mobileVideo: { src: "/managed-mobile.mp4", alt: "", resourceType: "video" as const },
  poster: { src: "/managed-poster.jpg", alt: "Poster", resourceType: "image" as const },
};

describe("HeroSection", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it.each([[390, "/managed-mobile.mp4"], [639, "/managed-mobile.mp4"], [640, "/managed-desktop.mp4"], [1024, "/managed-desktop.mp4"]])("loads only the responsive video at %i pixels", (width, expectedSource) => {
    mockMediaPreferences(width);
    render(<HeroSection media={heroMedia} />);
    const video = document.querySelector(".stitch-hero-video") as HTMLVideoElement;
    expect(video).toHaveAttribute("src", expectedSource);
    expect(video.querySelectorAll("source")).toHaveLength(0);
    expect(screen.getByRole("heading", { level: 1, name: "Daily Habit Fitness Gym" })).toHaveClass("sr-only");
  });

  it("switches and restarts the video at the 640px breakpoint", () => {
    const viewport = mockMediaPreferences(639);
    render(<HeroSection media={heroMedia} />);
    const video = document.querySelector(".stitch-hero-video") as HTMLVideoElement;
    expect(video).toHaveAttribute("src", "/managed-mobile.mp4");
    viewport.resize(640);
    expect(video).toHaveAttribute("src", "/managed-desktop.mp4");
    expect(video.load).toHaveBeenCalledTimes(2);
    expect(video.play).toHaveBeenCalledTimes(2);
  });

  it("uses the desktop video when no mobile video is configured", () => {
    mockMediaPreferences(390);
    render(<HeroSection media={{ ...heroMedia, mobileVideo: null }} />);
    expect(document.querySelector(".stitch-hero-video")).toHaveAttribute("src", "/managed-desktop.mp4");
  });

  it("uses the poster when motion is reduced or the video fails", () => {
    mockMediaPreferences(1280, true);
    const reduced = render(<HeroSection media={heroMedia} />);
    expect(document.querySelector(".stitch-hero-video")).not.toBeInTheDocument();
    expect(document.querySelector(".stitch-hero-fallback")).toHaveAttribute("src", "/managed-poster.jpg");
    reduced.unmount();

    mockMediaPreferences(1280);
    render(<HeroSection media={heroMedia} />);
    act(() => document.querySelector(".stitch-hero-video")?.dispatchEvent(new Event("error")));
    expect(document.querySelector(".stitch-hero-video")).toHaveClass("is-failed");
    expect(document.querySelector(".stitch-hero-fallback")).toHaveAttribute("src", "/managed-poster.jpg");
  });

  it("keeps playback muted, inline, looping, and free of visible controls", () => {
    mockMediaPreferences(1280);
    render(<HeroSection media={heroMedia} />);
    const video = document.querySelector(".stitch-hero-video") as HTMLVideoElement;
    expect(video).toHaveAttribute("autoplay");
    expect(video).toHaveAttribute("loop");
    expect(video.muted).toBe(true);
    expect(video).toHaveAttribute("playsinline");
    expect(video).toHaveAttribute("preload", "auto");
    expect(video).not.toHaveAttribute("controls");
  });
});
