import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

type Rgb = readonly [number, number, number];
type Overlay = { rgb: Rgb; alpha: number };

const tokens = readFileSync(resolve("src/styles/tokens.css"), "utf8");
const white: Rgb = [255, 255, 255];

function token(name: string) {
  const match = tokens.match(new RegExp(`--pose-${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`Missing color token: ${name}`);
  return match[1].trim();
}

function textColor(name: string): Rgb {
  const match = /^#([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(token(name));
  if (!match) throw new Error(`Expected hex color in ${name}`);
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
}

function overlay(name: string): Overlay {
  const match = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)$/.exec(token(name));
  if (!match) throw new Error(`Expected RGB and alpha in ${name}`);
  return { rgb: [Number(match[1]), Number(match[2]), Number(match[3])], alpha: Number(match[4]) };
}

function composite({ rgb, alpha }: Overlay, [r, g, b]: Rgb): Rgb {
  const blend = (front: number, back: number) => front * alpha + back * (1 - alpha);
  return [blend(rgb[0], r), blend(rgb[1], g), blend(rgb[2], b)];
}

function luminance([r, g, b]: Rgb) {
  const linear = (value: number) => {
    const srgb = value / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrastRatio(foreground: Rgb, background: Rgb) {
  const a = luminance(foreground), b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const start = overlay("banner-overlay-start");
const mid = overlay("banner-overlay-mid");
const end = overlay("banner-overlay-end");
const mobileTop = overlay("banner-overlay-mobile-top");
const panel = overlay("banner-panel");
const body = textColor("on-primary");
const help = textColor("sidebar-text");

// The desktop text region extends into the transition beyond the middle stop.
function desktopAt75(): Overlay {
  const fraction = (0.75 - 0.6) / (1 - 0.6);
  const mix = (from: number, to: number) => from + (to - from) * fraction;
  return {
    rgb: [mix(mid.rgb[0], end.rgb[0]), mix(mid.rgb[1], end.rgb[1]), mix(mid.rgb[2], end.rgb[2])],
    alpha: mix(mid.alpha, end.alpha),
  };
}

it.each([
  { point: "desktop left", background: composite(start, white) },
  { point: "desktop middle", background: composite(mid, white) },
  { point: "desktop end of text region", background: composite(desktopAt75(), white) },
  { point: "mobile top", background: composite(mobileTop, white) },
  { point: "mobile bottom", background: composite(start, white) },
])("keeps body text and the heading readable at $point over white", ({ background }) => {
  expect(contrastRatio(body, background), "normal text").toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(body, background), "large heading").toBeGreaterThanOrEqual(3);
});

it.each([
  { point: "desktop right", background: composite(end, white) },
  { point: "mobile top", background: composite(mobileTop, white) },
])("keeps help text readable in the period picker at $point", ({ background }) => {
  const panelBackground = composite(panel, background);
  expect(contrastRatio(body, panelBackground)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(help, panelBackground)).toBeGreaterThanOrEqual(4.5);
});
