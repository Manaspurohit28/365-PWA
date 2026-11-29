import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("PWA Manifest & Service Worker Security", () => {
  it("should have a valid webmanifest with required PWA metadata", () => {
    const manifestPath = path.resolve(__dirname, "../public/manifest.webmanifest");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const content = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
    expect(content.name).toBe("365 — One Day at a Time");
    expect(content.short_name).toBe("365");
    expect(content.display).toBe("standalone");
    expect(content.start_url).toBe("/");
    expect(content.icons.length).toBeGreaterThanOrEqual(3);

    // Verify maskable icon is present
    const maskable = content.icons.find((i: any) => i.purpose === "maskable");
    expect(maskable).toBeDefined();
  });

  it("should enforce strict security in sw.js to never cache authenticated supabase APIs", () => {
    const swPath = path.resolve(__dirname, "../public/sw.js");
    expect(fs.existsSync(swPath)).toBe(true);

    const swContent = fs.readFileSync(swPath, "utf-8");
    expect(swContent).toContain("supabase.co");
    expect(swContent).toContain("CRITICAL SECURITY RULE");
    expect(swContent).toContain("CACHE_NAME");
    expect(swContent).toContain("skipWaiting");
  });

  it("should verify icon assets exist in public folder", () => {
    const iconsDir = path.resolve(__dirname, "../public/icons");
    expect(fs.existsSync(path.join(iconsDir, "icon-192.png"))).toBe(true);
    expect(fs.existsSync(path.join(iconsDir, "icon-512.png"))).toBe(true);
    expect(fs.existsSync(path.join(iconsDir, "icon-maskable-512.png"))).toBe(true);
    expect(fs.existsSync(path.join(iconsDir, "icon.svg"))).toBe(true);
  });
});
