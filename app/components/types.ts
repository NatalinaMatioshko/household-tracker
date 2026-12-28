/** Product categories used in the local UI. */
export type ProductCategory =
  | "HYGIENE"
  | "CARE"
  | "HOUSEHOLD_CHEMICALS"
  | "LAUNDRY"
  | "KITCHEN"
  | "OTHER";

export const CATEGORY_OPTIONS: ProductCategory[] = [
  "HYGIENE",
  "CARE",
  "HOUSEHOLD_CHEMICALS",
  "LAUNDRY",
  "KITCHEN",
  "OTHER",
];

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  HYGIENE: "Гігієна",
  CARE: "Догляд",
  HOUSEHOLD_CHEMICALS: "Побутова хімія",
  LAUNDRY: "Прання",
  KITCHEN: "Кухня",
  OTHER: "Інше",
};

export function categoryLabel(category: ProductCategory): string {
  return CATEGORY_LABELS[category];
}

export interface Purchase {
  id: string;
  datePurchased: string;
  dateEnded: string | null;
  price: number;
  quantity: number;
  store?: string;
  notes?: string;
}

export interface Product {
  id: string;
  name: string;
  brand?: string;
  category: ProductCategory;
  /** Compressed JPEG/PNG data URL */
  image?: string;
  /** Pastel accent swatch hex */
  accentColor?: string;
  purchases: Purchase[];
}

/** Soft pastel swatches (FoB-style color row) */
export const ACCENT_SWATCHES = [
  "#A8D4F0",
  "#C9B8E8",
  "#B8E0D2",
  "#F5C9B8",
  "#F0D6DE",
  "#D7E8F4",
  "#E4DFF0",
  "#F3D0C8",
  "#D8EFE8",
  "#F5DDD4",
] as const;

export type AccentSwatch = (typeof ACCENT_SWATCHES)[number];

const CATEGORY_ACCENTS: Record<ProductCategory, string> = {
  HYGIENE: ACCENT_SWATCHES[2],
  CARE: ACCENT_SWATCHES[3],
  HOUSEHOLD_CHEMICALS: ACCENT_SWATCHES[0],
  LAUNDRY: ACCENT_SWATCHES[5],
  KITCHEN: ACCENT_SWATCHES[9],
  OTHER: ACCENT_SWATCHES[1],
};

export function defaultAccentForCategory(category: ProductCategory): string {
  return CATEGORY_ACCENTS[category] ?? ACCENT_SWATCHES[2];
}

export interface NewPurchaseForm {
  datePurchased: string;
  dateEnded: string;
  price: number;
  quantity: number;
  store: string;
  notes: string;
}

export const emptyNewPurchase = (): NewPurchaseForm => ({
  datePurchased: "",
  dateEnded: "",
  price: 0,
  quantity: 1,
  store: "",
  notes: "",
});

/** Payload to create a product + first purchase together in the UI. */
export interface NewProductInput {
  name: string;
  brand?: string;
  category: ProductCategory;
  image?: string;
  accentColor?: string;
  datePurchased: string;
  price: number;
  quantity: number;
  store?: string;
  notes?: string;
}

export function formatDateUk(value: string): string {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return date.toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatPrice(price: number): string {
  return `${price.toLocaleString("uk-UA")} ₴`;
}

export function optionalText(
  value: string | undefined | null,
): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Latest purchase date (YYYY-MM-DD), or empty if none. */
export function latestPurchaseDate(product: Product): string {
  if (!product.purchases.length) return "";
  return product.purchases.reduce(
    (latest, purchase) =>
      purchase.datePurchased > latest ? purchase.datePurchased : latest,
    product.purchases[0].datePurchased,
  );
}

/** Newest latest-purchase first. */
export function sortProductsByPurchaseDate(products: Product[]): Product[] {
  return [...products].sort((a, b) =>
    latestPurchaseDate(b).localeCompare(latestPurchaseDate(a)),
  );
}
