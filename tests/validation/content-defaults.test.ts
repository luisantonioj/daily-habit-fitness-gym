import { describe, expect, it } from "vitest";
import { communityPhotos } from "@/content/community-photos";
import { stitchContent } from "@/content/site";
import { getContentDefaults, upgradeContentPayload } from "@/lib/ops/content-defaults";

describe("operations content defaults and upgrades", () => {
  it("uses the current bundled hero videos and curated community manifest order", () => {
    const defaults = getContentDefaults();
    expect(defaults.hero.desktopVideo?.src).toBe("/videos/daily-habit-video-web.mp4");
    expect(defaults.hero.mobileVideo?.src).toBe("/videos/daily-habit-video-mobile.mp4");
    expect(defaults.community.items).toHaveLength(communityPhotos.length);
    expect(defaults.community.items[0]).toMatchObject({
      media: { src: communityPhotos[0].src, width: communityPhotos[0].width, height: communityPhotos[0].height, alt: communityPhotos[0].alt },
    });
    expect(defaults.community.items.map((photo) => photo.media.src)).toEqual(communityPhotos.map((photo) => photo.src));
  });

  it("adds newly introduced landmarks without resetting existing settings or explicit empty lists", () => {
    const defaults = getContentDefaults();
    const legacy = { ...defaults.settings, hours: "Owner hours" };
    delete (legacy as Partial<typeof legacy>).landmarks;
    const upgraded = upgradeContentPayload("settings", legacy);
    expect(upgraded.hours).toBe("Owner hours");
    expect(upgraded.landmarks).toEqual(stitchContent.location.landmarks);
    expect(upgradeContentPayload("settings", { ...legacy, landmarks: [] }).landmarks).toEqual([]);
  });

  it("retains stored legacy hero copy while keeping owner photos and empty collections intact", () => {
    const defaults = getContentDefaults();
    const hero = upgradeContentPayload("hero", { ...defaults.hero, title: "Saved legacy heading", description: "Saved legacy paragraph" });
    expect(hero.title).toBe("Saved legacy heading");
    expect(hero.description).toBe("Saved legacy paragraph");
    expect(upgradeContentPayload("community", { items: [] }).items).toEqual([]);
  });
});
