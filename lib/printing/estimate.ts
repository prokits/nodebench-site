import { materials, printingConfig, qualities, type MaterialId, type QualityId } from "@/config/printing";

export type Size = { x: number; y: number; z: number };

// "model": measured from an uploaded STL. "sliced": weight and time typed in from the customer's slicer.
export type Part =
  | { source: "model"; volumeMm3: number; areaMm2: number }
  | { source: "sliced"; grams: number; minutes: number };

export type PrintOptions = {
  material: MaterialId;
  quality: QualityId;
  infill: number;
  supports: boolean;
  quantity: number;
};

export type Estimate = {
  gramsPerPart: number;
  minutesPerPart: number;
  quantity: number;
  materialCost: number;
  machineCost: number;
  setupFee: number;
  minimumTopUp: number;
  total: number;
};

export function estimatePrint(part: Part, options: PrintOptions): Estimate {
  const material = materials[options.material];
  const { machineRatePerHour, setupFeePerOrder, minimumOrder, shellThicknessMm, supportAllowance } = printingConfig;

  let gramsPerPart = part.source === "sliced" ? part.grams : 0;
  let minutesPerPart = part.source === "sliced" ? part.minutes : 0;

  if (part.source === "model") {
    const shell = Math.min(part.areaMm2 * shellThicknessMm, part.volumeMm3);
    const solid = shell + ((part.volumeMm3 - shell) * options.infill) / 100;
    const extruded = solid * (options.supports ? 1 + supportAllowance : 1);
    const flow = qualities[options.quality].flowMm3PerSecond * material.speedFactor;
    gramsPerPart = (extruded / 1000) * material.density;
    minutesPerPart = extruded / flow / 60;
  }

  const { quantity } = options;
  const materialCost = Math.round(gramsPerPart * quantity * material.pricePerGram);
  const machineCost = Math.round((minutesPerPart / 60) * quantity * machineRatePerHour);
  const subtotal = materialCost + machineCost + setupFeePerOrder;
  const minimumTopUp = Math.max(0, minimumOrder - subtotal);

  return {
    gramsPerPart,
    minutesPerPart,
    quantity,
    materialCost,
    machineCost,
    setupFee: setupFeePerOrder,
    minimumTopUp,
    total: subtotal + minimumTopUp,
  };
}

// Compares longest side to longest side, so a part that fits after rotating still counts.
export function fitsBuildVolume(size: Size) {
  const part = [size.x, size.y, size.z].sort((a, b) => b - a);
  const { x, y, z } = printingConfig.buildVolumeMm;
  const build = [x, y, z].sort((a, b) => b - a);
  return part.every((side, i) => side <= build[i]);
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: printingConfig.currency, maximumFractionDigits: 0 });
const inrPrecise = new Intl.NumberFormat("en-IN", { style: "currency", currency: printingConfig.currency, minimumFractionDigits: 2 });

export const formatPrice = (amount: number) => inr.format(amount);
export const formatRate = (amount: number) => inrPrecise.format(amount);

export function formatDuration(minutes: number) {
  const total = Math.max(1, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatGrams(grams: number) {
  return grams < 10 ? `${grams.toFixed(1)} g` : `${Math.round(grams).toLocaleString("en-IN")} g`;
}

export function formatSize({ x, y, z }: Size) {
  const f = (n: number) => (n < 10 ? n.toFixed(1) : Math.round(n).toString());
  return `${f(x)} × ${f(y)} × ${f(z)} mm`;
}
