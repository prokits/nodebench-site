export const makerTools = [
  {
    title: "Layer1",
    thumbnail: "/images/printing/panel.svg",
    url: "https://layer1.nodebench.com",
    description: "Control OctoPrint from a Raspberry Pi touchscreen.",
  },
  {
    title: "Zplane",
    thumbnail: "/images/printing/slices.webp",
    url: "https://zplane.nodebench.com",
    description: "Slice models and preview G-code in your browser.",
  },
];

export const printService = {
  title: "3D printing",
  url: "/3d-printing",
  description: "Upload an STL and get a price for your part.",
};

// The job the homepage demo prints, and the part its print-service example prices.
// Weight and time are what the calculator on /3d-printing gives for this vase.
export const demoPrint = {
  file: "helix-vase.gcode",
  heightMm: 130,
  layerHeightMm: 0.2,
  grams: 43,
  minutes: 146,
};
