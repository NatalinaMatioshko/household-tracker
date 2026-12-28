"use client";

import { useSyncExternalStore } from "react";
import type { Product, ProductCategory, Purchase } from "./types";
import { CATEGORY_LABELS, CATEGORY_OPTIONS, optionalText } from "./types";
import seedProductsJson from "../data/seedProducts.json";
import legacyLabelsJson from "../data/legacyLabels.json";

export const STORAGE_KEY = "householdProducts";

type Listener = () => void;

let listeners: Listener[] = [];
let cachedRaw: string | null | undefined = undefined;
let cachedProducts: Product[] = [];

const LABEL_TO_CATEGORY = Object.fromEntries(
  CATEGORY_OPTIONS.map((key) => [CATEGORY_LABELS[key], key]),
) as Record<string, ProductCategory>;

function mapCategory(value: unknown): ProductCategory {
  if (typeof value !== "string" || !value.trim()) return "OTHER";
  const trimmed = value.trim();
  if ((CATEGORY_OPTIONS as string[]).includes(trimmed)) {
    return trimmed as ProductCategory;
  }
  return LABEL_TO_CATEGORY[trimmed] ?? "OTHER";
}

function asId(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function collapseRepeated(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  const parts = trimmed.split(" ");
  if (parts.length >= 2 && parts.length % 2 === 0) {
    const mid = parts.length / 2;
    const left = parts.slice(0, mid).join(" ");
    const right = parts.slice(mid).join(" ");
    if (left === right) return left;
  }
  return trimmed;
}

function asDateOnly(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  // Accept YYYY-MM-DD; also ISO datetime → date part
  const iso = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  return iso ? iso[1] : null;
}

export function normalizePurchase(raw: unknown): Purchase | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;

  const datePurchased = asDateOnly(p.datePurchased);
  if (!datePurchased) return null;

  const priceRaw = typeof p.price === "number" ? p.price : Number(p.price);
  const price = Number.isFinite(priceRaw) ? priceRaw : 0;
  const quantityRaw =
    typeof p.quantity === "number" ? p.quantity : Number(p.quantity);
  const quantity =
    Number.isFinite(quantityRaw) && quantityRaw > 0
      ? Math.floor(quantityRaw)
      : 1;

  const dateEndedRaw = p.dateEnded;
  const dateEnded =
    dateEndedRaw == null || dateEndedRaw === ""
      ? null
      : asDateOnly(dateEndedRaw);

  return {
    id: asId(p.id) ?? crypto.randomUUID(),
    datePurchased,
    dateEnded,
    price,
    quantity,
    store: optionalText(typeof p.store === "string" ? p.store : undefined),
    notes: optionalText(typeof p.notes === "string" ? p.notes : undefined),
  };
}

export function normalizeProduct(raw: unknown): Product | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;

  const name =
    typeof p.name === "string" ? collapseRepeated(p.name) : "";
  if (!name) return null;

  const purchases = Array.isArray(p.purchases)
    ? p.purchases
        .map(normalizePurchase)
        .filter((purchase): purchase is Purchase => purchase !== null)
    : [];

  const image =
    typeof p.image === "string" && p.image.startsWith("data:image/")
      ? p.image
      : undefined;
  const accentColor =
    typeof p.accentColor === "string" &&
    /^#[0-9A-Fa-f]{6}$/.test(p.accentColor)
      ? p.accentColor
      : undefined;

  return {
    id: asId(p.id) ?? crypto.randomUUID(),
    name,
    brand: optionalText(
      typeof p.brand === "string" ? collapseRepeated(p.brand) : undefined,
    ),
    category: mapCategory(p.category),
    image,
    accentColor,
    purchases,
  };
}

export type ParseProductsResult = {
  products: Product[];
  skippedProducts: number;
  skippedPurchases: number;
  parseError: string | null;
};

/** Parse a householdProducts-shaped JSON string/array into products. */
export function parseProductsJson(raw: string): ParseProductsResult {
  const empty = (parseError: string | null): ParseProductsResult => ({
    products: [],
    skippedProducts: 0,
    skippedPurchases: 0,
    parseError,
  });

  const trimmed = raw.trim();
  if (!trimmed) return empty("Вставте JSON-масив засобів.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return empty("Невалідний JSON — перевірте синтаксис.");
  }

  if (!Array.isArray(parsed)) {
    return empty("Очікується JSON-масив (як у localStorage householdProducts).");
  }

  const products: Product[] = [];
  let skippedProducts = 0;
  let skippedPurchases = 0;

  for (const item of parsed) {
    if (!item || typeof item !== "object") {
      skippedProducts += 1;
      continue;
    }
    const record = item as Record<string, unknown>;
    const before = Array.isArray(record.purchases) ? record.purchases.length : 0;
    const product = normalizeProduct(item);
    if (!product) {
      skippedProducts += 1;
      continue;
    }
    skippedPurchases += Math.max(0, before - product.purchases.length);
    products.push(product);
  }

  return {
    products,
    skippedProducts,
    skippedPurchases,
    parseError: null,
  };
}

function parseProducts(raw: string | null): Product[] {
  if (!raw) return [];
  return parseProductsJson(raw).products;
}

const SEED_PRODUCTS: Product[] = parseProductsJson(
  JSON.stringify(seedProductsJson),
).products;

const LEGACY_LABELS = legacyLabelsJson as Record<
  string,
  { name: string; brand: string | null }
>;

function applySeedCatalog(products: Product[]): Product[] {
  const seedById = new Map(SEED_PRODUCTS.map((product) => [product.id, product]));
  return products.map((product) => {
    const seed = seedById.get(product.id);
    if (!seed) return product;
    const legacy = LEGACY_LABELS[product.id];
    const nameStillLegacy =
      !legacy ||
      product.name === legacy.name ||
      product.name === collapseRepeated(legacy.name) ||
      product.name === seed.name;
    const brandStillLegacy =
      !legacy ||
      (product.brand ?? null) === (legacy.brand ?? null) ||
      (product.brand ?? "") === collapseRepeated(legacy.brand ?? "") ||
      (product.brand ?? "") === (seed.brand ?? "");
    return {
      ...product,
      name: nameStillLegacy ? seed.name : product.name,
      brand: brandStillLegacy ? seed.brand : product.brand,
      image: product.image || seed.image,
      accentColor: product.accentColor || seed.accentColor,
    };
  });
}

function persistProducts(products: Product[]) {
  const raw = JSON.stringify(products);
  localStorage.setItem(STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedProducts = products;
}

function ensureCatalog(): Product[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  const stored = parseProducts(raw);
  const next = stored.length === 0 ? SEED_PRODUCTS : applySeedCatalog(stored);
  const serialized = JSON.stringify(next);
  if (raw !== serialized) {
    persistProducts(next);
  } else {
    cachedRaw = raw;
    cachedProducts = next;
  }
  return next;
}

function getClientSnapshot(): Product[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedProducts = ensureCatalog();
  }
  return cachedProducts;
}

function getServerSnapshot(): Product[] {
  return [];
}

function subscribe(onStoreChange: Listener) {
  listeners = [...listeners, onStoreChange];
  ensureCatalog();
  return () => {
    listeners = listeners.filter((listener) => listener !== onStoreChange);
  };
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeProducts(products: Product[]) {
  try {
    persistProducts(products);
    emitChange();
  } catch (error) {
    console.error("Failed to save products to storage:", error);
  }
}

function productKey(product: Product): string {
  return `${product.name.trim().toLowerCase()}|${product.category}|${(product.brand ?? "").trim().toLowerCase()}`;
}

function purchaseKey(purchase: Purchase): string {
  return `${purchase.datePurchased}|${purchase.price}|${purchase.quantity}`;
}

/** Merge imported products into existing list (by id or name+category+brand). */
export function mergeProducts(
  existing: Product[],
  incoming: Product[],
): { next: Product[]; addedProducts: number; addedPurchases: number } {
  const byId = new Map(existing.map((p) => [p.id, p]));
  const byKey = new Map(existing.map((p) => [productKey(p), p]));
  let addedProducts = 0;
  let addedPurchases = 0;

  const next = [...existing];

  for (const item of incoming) {
    const matched =
      byId.get(item.id) ?? byKey.get(productKey(item)) ?? null;

    if (!matched) {
      next.push(item);
      byId.set(item.id, item);
      byKey.set(productKey(item), item);
      addedProducts += 1;
      addedPurchases += item.purchases.length;
      continue;
    }

    const existingKeys = new Set(matched.purchases.map(purchaseKey));
    const extra = item.purchases.filter((p) => !existingKeys.has(purchaseKey(p)));
    if (extra.length === 0) continue;

    const updated: Product = {
      ...matched,
      brand: matched.brand || item.brand,
      image: matched.image || item.image,
      accentColor: matched.accentColor || item.accentColor,
      purchases: [...matched.purchases, ...extra],
    };
    const idx = next.findIndex((p) => p.id === matched.id);
    if (idx >= 0) next[idx] = updated;
    byId.set(updated.id, updated);
    byKey.set(productKey(updated), updated);
    addedPurchases += extra.length;
  }

  return { next, addedProducts, addedPurchases };
}

export function useProducts() {
  const products = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const setProducts = (
    next: Product[] | ((prev: Product[]) => Product[]),
  ) => {
    const prev = getClientSnapshot();
    const value = typeof next === "function" ? next(prev) : next;
    writeProducts(value);
  };

  return { products, setProducts };
}
