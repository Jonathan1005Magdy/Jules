export interface TreeStyle {
  id: string;
  name: string;
  /** foliage gradient stops (top -> bottom) */
  foliage: [string, string, string];
  /** particle colors sprinkled through the canopy */
  sparkle: string[];
  /** garland light colors */
  lights: string[];
  /** bauble palette */
  baubles: string[];
  star: string;
  garland: string;
  /** page backdrop gradient */
  sky: [string, string];
  /** special rendering flags */
  snowCaps?: boolean;
  glow?: boolean;
  frost?: boolean;
  lace?: boolean;
  glitch?: boolean;
  neonOutline?: boolean;
}

export const TREE_STYLES: TreeStyle[] = [
  {
    id: "classic",
    name: "Classic",
    foliage: ["#1e6b3a", "#14532d", "#0b3d20"],
    sparkle: ["#7dd3a8", "#2f9e5f", "#a7e8c5"],
    lights: ["#fbbf24", "#f87171", "#facc15", "#ffffff"],
    baubles: ["#dc2626", "#f5c451", "#e8eef5", "#b91c1c"],
    star: "#f5c451",
    garland: "#f5c451",
    sky: ["#071510", "#0d2b1e"],
  },
  {
    id: "silver",
    name: "Silver",
    foliage: ["#9fb4c4", "#71889c", "#4d6376"],
    sparkle: ["#e6eef5", "#c3d4e2", "#ffffff"],
    lights: ["#ffffff", "#dbeafe", "#e0f2fe", "#f8fafc"],
    baubles: ["#e2e8f0", "#cbd5e1", "#f8fafc", "#94a3b8"],
    star: "#ffffff",
    garland: "#e2e8f0",
    sky: ["#0b1220", "#16233b"],
  },
  {
    id: "blush",
    name: "Blush",
    foliage: ["#e8a2b4", "#d67d97", "#b85a78"],
    sparkle: ["#f8cdd8", "#f3a8bf", "#fde3ea"],
    lights: ["#fda4af", "#fbcfe8", "#ffe4e6", "#ffffff"],
    baubles: ["#f9a8d4", "#fbcfe8", "#ffffff", "#f472b6"],
    star: "#fbcfe8",
    garland: "#fda4af",
    sky: ["#1c0f16", "#33192a"],
  },
  {
    id: "snowy",
    name: "Snowy",
    foliage: ["#b9e2d2", "#7fb8a4", "#4c9379"],
    sparkle: ["#ffffff", "#e6f7f2", "#cdeee4"],
    lights: ["#ffffff", "#bae6fd", "#fef9c3", "#e0f2fe"],
    baubles: ["#ffffff", "#bae6fd", "#e0f2fe", "#f0fdfa"],
    star: "#ffffff",
    garland: "#e0f2fe",
    sky: ["#0a1a24", "#123243"],
    snowCaps: true,
  },
  {
    id: "midnight",
    name: "Midnight",
    foliage: ["#2b3a8f", "#1c2565", "#111740"],
    sparkle: ["#8ea2ff", "#5b74e8", "#c7d2fe"],
    lights: ["#a5b4fc", "#818cf8", "#e0e7ff", "#ffffff"],
    baubles: ["#6366f1", "#a5b4fc", "#e0e7ff", "#4338ca"],
    star: "#c7d2fe",
    garland: "#a5b4fc",
    sky: ["#05060f", "#0d1030"],
    glow: true,
  },
  {
    id: "fairy",
    name: "Fairy",
    foliage: ["#7c5cd6", "#5b3fae", "#3d2780"],
    sparkle: ["#c4b5fd", "#f0abfc", "#a78bfa"],
    lights: ["#f0abfc", "#c4b5fd", "#fde68a", "#ffffff"],
    baubles: ["#e879f9", "#f5c451", "#c4b5fd", "#ffffff"],
    star: "#fde68a",
    garland: "#f0abfc",
    sky: ["#12081f", "#241040"],
    glow: true,
  },
  {
    id: "neon",
    name: "Neon",
    foliage: ["#0e3b2e", "#08291f", "#041a13"],
    sparkle: ["#34ffb0", "#00e5ff", "#a3ffce"],
    lights: ["#00e5ff", "#39ff88", "#ff2fd6", "#f9ff21"],
    baubles: ["#00e5ff", "#39ff88", "#ff2fd6", "#f9ff21"],
    star: "#39ff88",
    garland: "#00e5ff",
    sky: ["#02060a", "#071826"],
    neonOutline: true,
  },
  {
    id: "lace",
    name: "Lace",
    foliage: ["#f3ead9", "#e3d3b8", "#c9ae83"],
    sparkle: ["#fffaf0", "#f5ead2", "#ffffff"],
    lights: ["#ffffff", "#fef3c7", "#fff7ed", "#fde68a"],
    baubles: ["#ffffff", "#fde68a", "#fef3c7", "#e7d8b8"],
    star: "#f5d98b",
    garland: "#e8d9bd",
    sky: ["#17110b", "#2c2013"],
    lace: true,
  },
  {
    id: "glitch",
    name: "Glitch",
    foliage: ["#14532d", "#0f3d24", "#0a2e1a"],
    sparkle: ["#ff2fd6", "#00e5ff", "#f9ff21"],
    lights: ["#ff2fd6", "#00e5ff", "#f9ff21", "#39ff88"],
    baubles: ["#ff2fd6", "#00e5ff", "#f9ff21", "#39ff88"],
    star: "#ff2fd6",
    garland: "#00e5ff",
    sky: ["#0a0512", "#160b26"],
    glitch: true,
  },
  {
    id: "pink",
    name: "Pink",
    foliage: ["#ff7eb6", "#f2548f", "#d6336c"],
    sparkle: ["#ffb3d1", "#ff8fbe", "#ffd6e7"],
    lights: ["#ffd6e7", "#ffffff", "#ff8fbe", "#ffe4f0"],
    baubles: ["#ffffff", "#ffd6e7", "#ff5c9e", "#ffb3d1"],
    star: "#ffffff",
    garland: "#ffd6e7",
    sky: ["#1d0714", "#36102a"],
  },
];
