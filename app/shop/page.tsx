import type { Metadata } from "next";
import { CatalogUnavailable } from "@/components/catalog/CatalogUnavailable";
import { CatalogPage } from "@/components/catalog/CatalogPage";
import { getStorefrontCatalog } from "@/lib/commerce/catalog";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Shop all",
    description:
      "Explore every current drop, core style, hoodie, crewneck, and heavyweight graphic tee.",
    alternates: { canonical: "/shop" },
  };
}

export default async function ShopPage() {
  const catalog = await getStorefrontCatalog();
  return catalog ? <CatalogPage products={catalog} /> : <CatalogUnavailable />;
}
