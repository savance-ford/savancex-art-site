import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogUnavailable } from "@/components/catalog/CatalogUnavailable";
import { CatalogPage } from "@/components/catalog/CatalogPage";
import {
  categorySlugToName,
  getStorefrontCatalog,
  isValidCategorySlug,
} from "@/lib/commerce/catalog";

interface CategoryPageProps {
  readonly params: Promise<{ category: string }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { category: categorySlug } = await params;
  if (!isValidCategorySlug(categorySlug)) notFound();

  const category = categorySlugToName(categorySlug);
  const description = `Explore all ${category.toLowerCase()} in the current placeholder catalog.`;

  return {
    title: category,
    description,
    alternates: { canonical: `/shop/${categorySlug}` },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category: categorySlug } = await params;
  if (!isValidCategorySlug(categorySlug)) notFound();

  const catalog = await getStorefrontCatalog();
  if (!catalog) return <CatalogUnavailable />;
  const category = categorySlugToName(categorySlug);

  return (
    <CatalogPage
      products={catalog.filter((product) => product.category === category)}
      category={category}
    />
  );
}
