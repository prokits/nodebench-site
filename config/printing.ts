// Rates and options for the 3D printing calculator on /3d-printing.
// Every price here is a placeholder. Edit this file to set your own.

export const printingConfig = {
  currency: "INR",
  machineRatePerHour: 60,
  setupFeePerOrder: 100,
  minimumOrder: 300,
  maxQuantity: 100,
  maxFileSizeMb: 100,
  buildVolumeMm: { x: 250, y: 250, z: 250 },

  // Walls plus top and bottom layers, as one average thickness. The calculator
  // treats this much of the part as solid, whatever the infill.
  shellThicknessMm: 1,
  // Extra material and time added when the customer asks for supports.
  supportAllowance: 0.15,
};

export const materials = {
  pla: {
    name: "PLA",
    use: "Prototypes, models and display pieces",
    pricePerGram: 2.5,
    density: 1.24,
    speedFactor: 1,
    colours: ["Black", "White", "Grey", "Red", "Orange", "Blue", "Green", "Yellow"],
  },
  petg: {
    name: "PETG",
    use: "Functional parts that need toughness and some heat resistance",
    pricePerGram: 3,
    density: 1.27,
    speedFactor: 0.9,
    colours: ["Black", "White", "Grey", "Blue", "Clear"],
  },
  abs: {
    name: "ABS",
    use: "Enclosures and parts that get hot, like car interiors",
    pricePerGram: 3,
    density: 1.04,
    speedFactor: 0.9,
    colours: ["Black", "White", "Grey"],
  },
  asa: {
    name: "ASA",
    use: "Outdoor parts that sit in the sun",
    pricePerGram: 4,
    density: 1.07,
    speedFactor: 0.9,
    colours: ["Black", "White"],
  },
  tpu: {
    name: "TPU",
    use: "Flexible parts: gaskets, bumpers, phone cases",
    pricePerGram: 5,
    density: 1.21,
    speedFactor: 0.4,
    colours: ["Black", "White", "Red"],
  },
} as const;

// Average extrusion rate in mm³ per second, including travel and slow outer walls.
export const qualities = {
  fine: { name: "Fine", layerHeightMm: 0.12, flowMm3PerSecond: 2.5, note: "Smoothest surface, slowest" },
  standard: { name: "Standard", layerHeightMm: 0.2, flowMm3PerSecond: 4, note: "Right for most parts" },
  draft: { name: "Draft", layerHeightMm: 0.28, flowMm3PerSecond: 6, note: "Visible layers, fastest" },
} as const;

export const infills = [
  { percent: 15, name: "Light", note: "Display pieces" },
  { percent: 25, name: "Standard", note: "Everyday parts" },
  { percent: 50, name: "Strong", note: "Parts under load" },
  { percent: 100, name: "Solid", note: "Maximum strength" },
] as const;

export const colourSwatches: Record<string, string> = {
  Black: "#1c1c1c",
  White: "#f7f7f5",
  Grey: "#8a8d91",
  Red: "#d42d2d",
  Orange: "#f47a20",
  Blue: "#2457c5",
  Green: "#2f8f46",
  Yellow: "#f2c230",
  Clear: "rgba(200, 225, 235, 0.45)",
};

export type MaterialId = keyof typeof materials;
export type QualityId = keyof typeof qualities;
export type InfillPercent = (typeof infills)[number]["percent"];
