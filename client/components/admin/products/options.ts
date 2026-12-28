/** The choices in the product form. The backend checks the same values in product.schema.ts. */
export const SOLD_AS = [
  { value: "piece", label: "One piece" },
  { value: "pair", label: "Pair" },
  { value: "set", label: "Set" },
  { value: "pack", label: "Pack" },
];

export const AUDIENCES = [
  { value: "girls", label: "Girls" },
  { value: "boys", label: "Boys" },
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
];

export const LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const APPARATUS = [
  { value: "floor", label: "Floor" },
  { value: "vault", label: "Vault" },
  { value: "uneven-bars", label: "Uneven bars" },
  { value: "balance-beam", label: "Balance beam" },
  { value: "pommel-horse", label: "Pommel horse" },
  { value: "still-rings", label: "Still rings" },
  { value: "parallel-bars", label: "Parallel bars" },
  { value: "high-bar", label: "High bar" },
  { value: "rhythmic", label: "Rhythmic" },
  { value: "trampoline", label: "Trampoline" },
];

/** One press adds all of them. Sizes that don't apply can be taken off again. */
export const SIZE_SETS = [
  { label: "Adult XS to XL", sizes: ["XS", "S", "M", "L", "XL"] },
  { label: "Kids 4 to 14", sizes: ["4", "6", "8", "10", "12", "14"] },
  { label: "Grips 00 to 4", sizes: ["00", "0", "1", "2", "3", "4"] },
];

export const COMMON_COLORS = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#ffffff" },
  { name: "Yellow", hex: "#f5b800" },
  { name: "Red", hex: "#c8281e" },
  { name: "Pink", hex: "#ec5f9b" },
  { name: "Purple", hex: "#6d3bbd" },
  { name: "Royal blue", hex: "#1f4fd1" },
  { name: "Navy", hex: "#14213f" },
  { name: "Brown", hex: "#8a5a33" },
];

export const MAX_PHOTOS = 8;
export const MAX_SIZES = 20;
export const MAX_COLORS = 12;
