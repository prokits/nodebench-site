// Draws a fluted vase the way a slicer previews G-code: one closed loop per layer,
// stacked from the bed up. Each loop is filled so it hides what is behind it, and
// its front edge is stroked in a shade picked from the surface normal.

const HEIGHT_MM = 130;
const STEPS = 260; // loops drawn, one every 0.5 mm
const POINTS = 192; // samples around each loop
const SHADES = 18;
const FLUTES = 16;
const TILT = (22 * Math.PI) / 180;
const BED_MM = 78; // half the width of the plate
const BED_YAW = (-33 * Math.PI) / 180;

// Radius in mm at nine evenly spaced heights, from the base to the lip.
const PROFILE = [30, 39.5, 45.5, 46, 42, 35.5, 29, 27.5, 33];

const DEEP = [70, 18, 10];
const CORAL = [243, 85, 65];
const LIGHT = [255, 190, 174];

function radius(t: number) {
  const last = PROFILE.length - 1;
  const x = Math.min(Math.max(t, 0), 1) * last;
  const i = Math.min(Math.floor(x), last - 1);
  const f = x - i;
  const a = PROFILE[Math.max(i - 1, 0)], b = PROFILE[i], c = PROFILE[i + 1], d = PROFILE[Math.min(i + 2, last)];
  return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
}

function shade(level: number) {
  const t = level / (SHADES - 1);
  const [from, to, f] = t < 0.62 ? [DEEP, CORAL, t / 0.62] : [CORAL, LIGHT, (t - 0.62) / 0.38];
  return `rgb(${from.map((channel, i) => Math.round(channel + (to[i] - channel) * f)).join(" ")})`;
}

// Loop geometry in millimetres, computed once and shared by every canvas.
const loopX = new Float32Array((STEPS + 1) * POINTS);
const loopY = new Float32Array((STEPS + 1) * POINTS);
const loopShade = new Int8Array((STEPS + 1) * POINTS);
const palette = Array.from({ length: SHADES }, (_, level) => shade(level));

for (let step = 0; step <= STEPS; step++) {
  const t = step / STEPS;
  const r = radius(t);
  const slope = (radius(t + 0.01) - radius(t - 0.01)) / (0.02 * HEIGHT_MM);
  const twist = 2.5 * t;
  for (let point = 0; point < POINTS; point++) {
    const angle = (point / POINTS) * Math.PI * 2;
    const wave = FLUTES * (angle - twist);
    const length = r * (1 + 0.075 * Math.cos(wave));
    const change = -r * 0.075 * FLUTES * Math.sin(wave);
    const index = step * POINTS + point;
    loopX[index] = length * Math.cos(angle);
    loopY[index] = length * Math.sin(angle);

    // Outward normal of the loop at the middle of the segment that starts here.
    const mid = angle + Math.PI / POINTS;
    let nx = change * Math.sin(mid) + length * Math.cos(mid);
    let ny = length * Math.sin(mid) - change * Math.cos(mid);
    const size = Math.hypot(nx, ny);
    nx /= size;
    ny /= size;
    // Light from the front left, with surfaces that lean back toward the sky a little brighter.
    const lit = Math.max(0, nx * -0.58 + ny * 0.81) ** 0.85;
    const brightness = Math.min(1, Math.max(0, 0.14 + 0.8 * lit - slope * 0.5));
    loopShade[index] = ny > -0.2 ? Math.round(brightness * (SHADES - 1)) : -1;
  }
}

export type VaseRenderer = {
  resize(): void;
  /** `progress` runs from 0 on the bed to 1 at the lip. */
  draw(progress: number, time: number, nozzle: boolean): void;
};

export function createVaseRenderer(canvas: HTMLCanvasElement): VaseRenderer {
  const context = canvas.getContext("2d")!;
  // Finished layers are kept here, so a frame only has to add the new ones.
  const body = document.createElement("canvas");
  const bodyContext = body.getContext("2d")!;
  let drawn = -1;
  let width = 0, height = 0, ratio = 1;
  let scale = 1, centre = 0, floor = 0;

  const sin = Math.sin(TILT), cos = Math.cos(TILT);
  const x = (index: number) => centre + loopX[index] * scale;
  const y = (index: number, step: number) => floor - (step / STEPS) * HEIGHT_MM * cos * scale + loopY[index] * sin * scale;

  function trace(target: CanvasRenderingContext2D, step: number) {
    const start = step * POINTS;
    target.beginPath();
    target.moveTo(x(start), y(start, step));
    for (let point = 1; point < POINTS; point++) target.lineTo(x(start + point), y(start + point, step));
    target.closePath();
  }

  function addLayer(step: number) {
    const start = step * POINTS;
    trace(bodyContext, step);
    bodyContext.fillStyle = "#3b110a";
    bodyContext.fill();
    for (let level = 0; level < SHADES; level++) {
      let open = false;
      bodyContext.beginPath();
      for (let point = 0; point < POINTS; point++) {
        if (loopShade[start + point] !== level) {
          open = false;
          continue;
        }
        if (!open) bodyContext.moveTo(x(start + point), y(start + point, step));
        const next = start + ((point + 1) % POINTS);
        bodyContext.lineTo(x(next), y(next, step));
        open = true;
      }
      bodyContext.strokeStyle = palette[level];
      bodyContext.stroke();
    }
  }

  function bed() {
    const corner = (bx: number, by: number): [number, number] => {
      const rx = bx * Math.cos(BED_YAW) - by * Math.sin(BED_YAW);
      const ry = bx * Math.sin(BED_YAW) + by * Math.cos(BED_YAW);
      return [centre + rx * scale, floor + ry * sin * scale];
    };
    const line = (from: [number, number], to: [number, number]) => {
      context.moveTo(...from);
      context.lineTo(...to);
    };
    context.beginPath();
    line(corner(-BED_MM, -BED_MM), corner(BED_MM, -BED_MM));
    context.lineTo(...corner(BED_MM, BED_MM));
    context.lineTo(...corner(-BED_MM, BED_MM));
    context.closePath();
    context.fillStyle = "#1f1b19";
    context.fill();
    context.strokeStyle = "rgb(255 255 255 / 0.2)";
    context.lineWidth = 1;
    context.stroke();

    context.beginPath();
    for (let mark = -BED_MM + 13; mark < BED_MM; mark += 13) {
      line(corner(mark, -BED_MM), corner(mark, BED_MM));
      line(corner(-BED_MM, mark), corner(BED_MM, mark));
    }
    context.strokeStyle = "rgb(255 255 255 / 0.06)";
    context.stroke();

    const shadow = context.createRadialGradient(centre, floor, 0, centre, floor, PROFILE[0] * scale * 1.7);
    shadow.addColorStop(0.45, "rgb(0 0 0 / 0.5)");
    shadow.addColorStop(1, "rgb(0 0 0 / 0)");
    context.save();
    context.translate(0, floor);
    context.scale(1, sin);
    context.translate(0, -floor);
    context.fillStyle = shadow;
    context.beginPath();
    context.arc(centre, floor, PROFILE[0] * scale * 1.7, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function hotend(step: number, time: number) {
    const at = Math.floor(((time / 1700) % 1) * POINTS);
    const start = step * POINTS;

    // The stretch just laid down is still hot.
    for (let part = 0; part < 4; part++) {
      context.beginPath();
      for (let back = part * 8; back <= part * 8 + 8; back++) {
        const index = start + ((at - back + POINTS) % POINTS);
        if (back === part * 8) context.moveTo(x(index), y(index, step));
        else context.lineTo(x(index), y(index, step));
      }
      context.strokeStyle = `rgb(255 255 255 / ${0.95 - part * 0.22})`;
      context.lineWidth = 2.4 - part * 0.3;
      context.stroke();
    }

    const tipX = x(start + at), tipY = y(start + at, step);
    const glow = context.createRadialGradient(tipX, tipY, 0, tipX, tipY, 16);
    glow.addColorStop(0, "rgb(255 214 200 / 0.85)");
    glow.addColorStop(1, "rgb(243 85 65 / 0)");
    context.fillStyle = glow;
    context.fillRect(tipX - 16, tipY - 16, 32, 32);

    context.fillStyle = "#d9cfc7";
    context.beginPath();
    context.moveTo(tipX - 1.5, tipY - 2);
    context.lineTo(tipX + 1.5, tipY - 2);
    context.lineTo(tipX + 6, tipY - 12);
    context.lineTo(tipX - 6, tipY - 12);
    context.fill();
    context.fillStyle = "#7d746d";
    context.fillRect(tipX - 10, tipY - 27, 20, 15);
    context.fillStyle = "#b3a9a1";
    context.fillRect(tipX - 3, tipY - 46, 6, 19);
  }

  return {
    resize() {
      const box = canvas.getBoundingClientRect();
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas.width = body.width = Math.round(width * ratio);
      canvas.height = body.height = Math.round(height * ratio);
      drawn = -1;

      // Leave room for the hotend above the lip and the slider below the bed.
      const tall = HEIGHT_MM * cos + BED_MM * 1.3 * sin + PROFILE[8] * sin;
      scale = Math.min((width - 32) / (BED_MM * 2.75), (height - 132) / tall);
      centre = width / 2;
      floor = 62 + (HEIGHT_MM * cos + PROFILE[8] * sin) * scale + Math.max(0, (height - 132 - tall * scale) / 2);
    },

    draw(progress, time, nozzle) {
      if (!width) return;
      const step = Math.round(Math.min(Math.max(progress, 0), 1) * STEPS);

      if (step < drawn) {
        bodyContext.setTransform(1, 0, 0, 1, 0, 0);
        bodyContext.clearRect(0, 0, body.width, body.height);
        drawn = -1;
      }
      bodyContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      bodyContext.lineWidth = Math.max(1, (HEIGHT_MM * cos * scale) / STEPS + 0.35);
      bodyContext.lineJoin = "round";
      for (let next = drawn + 1; next <= step; next++) addLayer(next);
      drawn = step;

      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.lineJoin = "round";
      bed();
      if (progress <= 0) return;
      context.drawImage(body, 0, 0, width, height);

      // Looking down into the open top of the layer being printed.
      trace(context, step);
      context.fillStyle = "#2a0c07";
      context.fill();
      context.strokeStyle = "#ffc9bc";
      context.lineWidth = 1.5;
      context.stroke();

      if (nozzle && step < STEPS) hotend(step, time);
    },
  };
}
