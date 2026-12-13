"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { colourSwatches } from "@/config/printing";
import { useTheme } from "@/hooks/use-theme";

// Rendered at twice the display size and scaled down, which smooths the edges on 1x screens.
const RENDER_SCALE = 2;
const ASPECT = 0.6;
const AZIMUTH = (-35 * Math.PI) / 180;
const ELEVATION = (28 * Math.PI) / 180;
// In view space (right, up, away from the viewer): light from the upper left, in front.
const LIGHT = normalize(-0.45, 0.75, -0.5);
const GRID_STEPS_MM = [1, 2, 5, 10, 20, 25, 50, 100];

type Raster = {
  width: number;
  height: number;
  // Lighting per pixel: 0 where the part isn't, otherwise 0.28 (in shadow) to 1 (facing the light).
  shade: Float32Array;
  grid: number[];
  cellMm: number;
};

function normalize(x: number, y: number, z: number) {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

function rasterize(positions: Float32Array, unitScale: number, width: number, height: number): Raster {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const axis = i % 3;
    if (positions[i] < min[axis]) min[axis] = positions[i];
    if (positions[i] > max[axis]) max[axis] = positions[i];
  }

  // Centre the part over the origin with its base on the ground.
  const [cx, cy, cz] = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, min[2]];
  const cosA = Math.cos(AZIMUTH), sinA = Math.sin(AZIMUTH);
  const cosE = Math.cos(ELEVATION), sinE = Math.sin(ELEVATION);
  const view = (x: number, y: number, z: number) => {
    const px = x - cx, py = y - cy, pz = z - cz;
    const rx = px * cosA - py * sinA;
    const ry = px * sinA + py * cosA;
    return [rx, ry * sinE + pz * cosE, ry * cosE - pz * sinE];
  };

  // Grid on the ground, sized so about five squares span the part.
  const footprintMm = Math.max(max[0] - min[0], max[1] - min[1]) * unitScale;
  const cellMm = GRID_STEPS_MM.find((step) => footprintMm / step <= 6) ?? 200;
  const cell = cellMm / unitScale;
  const gx0 = Math.floor(min[0] / cell) * cell - cell, gx1 = Math.ceil(max[0] / cell) * cell + cell;
  const gy0 = Math.floor(min[1] / cell) * cell - cell, gy1 = Math.ceil(max[1] / cell) * cell + cell;
  const gridWorld: number[][] = [];
  for (let x = gx0; x <= gx1 + cell / 2; x += cell) gridWorld.push([x, gy0, x, gy1]);
  for (let y = gy0; y <= gy1 + cell / 2; y += cell) gridWorld.push([gx0, y, gx1, y]);

  // Fit the part and the grid into the frame.
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const include = (sx: number, sy: number) => {
    bounds[0] = Math.min(bounds[0], sx); bounds[1] = Math.min(bounds[1], sy);
    bounds[2] = Math.max(bounds[2], sx); bounds[3] = Math.max(bounds[3], sy);
  };
  for (let i = 0; i < positions.length; i += 3) {
    const [sx, sy] = view(positions[i], positions[i + 1], positions[i + 2]);
    include(sx, sy);
  }
  for (const [x0, y0, x1, y1] of gridWorld) {
    include(...(view(x0, y0, cz).slice(0, 2) as [number, number]));
    include(...(view(x1, y1, cz).slice(0, 2) as [number, number]));
  }
  const pad = width * 0.06;
  const scale = Math.min((width - pad * 2) / (bounds[2] - bounds[0] || 1), (height - pad * 2) / (bounds[3] - bounds[1] || 1));
  const ox = width / 2 - ((bounds[0] + bounds[2]) / 2) * scale;
  const oy = height / 2 + ((bounds[1] + bounds[3]) / 2) * scale;
  const toPixel = (x: number, y: number, z: number) => {
    const [sx, sy, depth] = view(x, y, z);
    return [ox + sx * scale, oy - sy * scale, depth];
  };

  const grid = gridWorld.flatMap(([x0, y0, x1, y1]) => [...toPixel(x0, y0, cz).slice(0, 2), ...toPixel(x1, y1, cz).slice(0, 2)]);

  const shade = new Float32Array(width * height);
  const depthBuffer = new Float32Array(width * height).fill(Infinity);

  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, ad] = toPixel(positions[i], positions[i + 1], positions[i + 2]);
    const [bx, by, bd] = toPixel(positions[i + 3], positions[i + 4], positions[i + 5]);
    const [qx, qy, qd] = toPixel(positions[i + 6], positions[i + 7], positions[i + 8]);

    const area = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
    if (Math.abs(area) < 1e-12) continue;

    // Face normal in view space (pixel y points down, so flip it to "up"). Lit from
    // whichever side faces the viewer, so meshes with flipped faces still render.
    const ux = bx - ax, uy = ay - by, ud = (bd - ad) * scale;
    const vx = qx - ax, vy = ay - qy, vd = (qd - ad) * scale;
    let [nx, ny, nd] = normalize(uy * vd - ud * vy, ud * vx - ux * vd, ux * vy - uy * vx);
    if (nd > 0) [nx, ny, nd] = [-nx, -ny, -nd];
    const light = 0.28 + 0.72 * Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nd * LIGHT[2]);

    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, qx)));
    const x1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx, qx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, qy)));
    const y1 = Math.min(height - 1, Math.ceil(Math.max(ay, by, qy)));
    const sign = area > 0 ? 1 : -1;

    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5;
        const w0 = ((qx - bx) * (py - by) - (qy - by) * (px - bx)) * sign;
        const w1 = ((ax - qx) * (py - qy) - (ay - qy) * (px - qx)) * sign;
        const w2 = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) * sign;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const depth = (w0 * ad + w1 * bd + w2 * qd) / (w0 + w1 + w2);
        const index = y * width + x;
        if (depth < depthBuffer[index]) {
          depthBuffer[index] = depth;
          shade[index] = light;
        }
      }
    }
  }

  return { width, height, shade, grid, cellMm };
}

// Black would vanish into its own shadows, so it's lifted to a dark grey.
const previewColours: Record<string, [number, number, number]> = {
  Black: [58, 58, 60],
  White: [236, 236, 232],
  Clear: [186, 214, 226],
};

function previewRgb(colour: string): [number, number, number] {
  if (previewColours[colour]) return previewColours[colour];
  const hex = (colourSwatches[colour] ?? "#f35541").replace("#", "");
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function paint(canvas: HTMLCanvasElement, raster: Raster, colour: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const foreground = getComputedStyle(document.documentElement).getPropertyValue("--foreground").trim();
  const ratio = canvas.width / raster.width;
  ctx.strokeStyle = `hsl(${foreground} / 0.16)`;
  ctx.lineWidth = Math.max(1, ratio);
  ctx.beginPath();
  for (let i = 0; i < raster.grid.length; i += 4) {
    ctx.moveTo(raster.grid[i] * ratio, raster.grid[i + 1] * ratio);
    ctx.lineTo(raster.grid[i + 2] * ratio, raster.grid[i + 3] * ratio);
  }
  ctx.stroke();

  const [r, g, b] = previewRgb(colour);
  const image = new ImageData(raster.width, raster.height);
  for (let i = 0; i < raster.shade.length; i++) {
    const light = raster.shade[i];
    if (!light) continue;
    // Past 0.85 the colour moves toward white, for a soft highlight.
    const lift = Math.max(0, light - 0.85) * 1.2;
    image.data[i * 4] = r * light + (255 - r) * lift;
    image.data[i * 4 + 1] = g * light + (255 - g) * lift;
    image.data[i * 4 + 2] = b * light + (255 - b) * lift;
    image.data[i * 4 + 3] = 255;
  }
  const layer = document.createElement("canvas");
  layer.width = raster.width;
  layer.height = raster.height;
  layer.getContext("2d")?.putImageData(image, 0, 0);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(layer, 0, 0, canvas.width, canvas.height);
}

export default function PartPreview({ positions, unitScale, colour, label }: {
  positions: Float32Array;
  unitScale: number;
  colour: string;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const { theme } = useTheme();
  const height = Math.round(width * ASPECT);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const raster = useMemo(
    () => (width ? rasterize(positions, unitScale, width * RENDER_SCALE, height * RENDER_SCALE) : null),
    [positions, unitScale, width, height]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !raster) return;
    const dpr = Math.min(window.devicePixelRatio || 1, RENDER_SCALE);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    paint(canvas, raster, colour);
  }, [raster, colour, theme, width, height]);

  return (
    <figure>
      <canvas ref={canvasRef} role="img" aria-label={label} className="block w-full aspect-[5/3] bg-surface-subtle" />
      {raster && (
        <figcaption className="mt-2 text-xs text-muted-foreground">Each grid square is {raster.cellMm} mm.</figcaption>
      )}
    </figure>
  );
}
