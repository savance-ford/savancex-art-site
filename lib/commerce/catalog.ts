import "server-only";

import { cache } from "react";

import { collections } from "@/data/collections";
import { CatalogUnavailableError } from "@/lib/commerce/catalog-errors";
import { catalogProvider } from "@/lib/commerce/catalog-provider";
import type { CatalogProduct, CommerceVariant } from "@/lib/commerce/types";
import type { ProductCategory, ProductCollection } from "@/types/commerce";

const CATEGORY_NAME_BY_SLUG = {
  "t-shirts": "T-Shirts",
  hoodies: "Hoodies",
  crewnecks: "Crewnecks",
} as const satisfies Readonly<Record<string, ProductCategory>>;

export type ProductCategorySlug = keyof typeof CATEGORY_NAME_BY_SLUG;

// null means the read failed. A successful empty result is still a valid catalog.
// Memoize this render only. The provider caches successful snapshots across requests.
export const getStorefrontCatalog = cache(
  async (): Promise<readonly CatalogProduct[] | null> => {
    try {
      return await catalogProvider.listProducts();
    } catch (error) {
      if (!(error instanceof CatalogUnavailableError)) throw error;
      return null;
    }
  },
);

export function getCollectionBySlug(
  slug: string,
): ProductCollection | undefined {
  return collections.find((collection) => collection.slug === slug);
}

export function getRelatedProducts(
  catalog: readonly CatalogProduct[],
  product: CatalogProduct,
  limit: number,
): readonly CatalogProduct[] {
  return catalog
    .filter(
      (candidate) =>
        candidate.id !== product.id &&
        (candidate.category === product.category ||
          candidate.collection === product.collection),
    )
    .slice(0, limit);
}

export async function getProductVariants(
  productId: string,
): Promise<readonly CommerceVariant[]> {
  return catalogProvider.getProductVariants(productId);
}

export async function getInventory(variantId: string): Promise<number | null> {
  return catalogProvider.getInventory(variantId);
}

export function isValidCategorySlug(slug: string): slug is ProductCategorySlug {
  return Object.hasOwn(CATEGORY_NAME_BY_SLUG, slug);
}

export function categorySlugToName(slug: ProductCategorySlug): ProductCategory;
export function categorySlugToName(slug: string): ProductCategory | undefined;
export function categorySlugToName(slug: string): ProductCategory | undefined {
  return isValidCategorySlug(slug) ? CATEGORY_NAME_BY_SLUG[slug] : undefined;
}
