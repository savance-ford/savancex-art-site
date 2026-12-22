import { CatalogUnavailable } from "@/components/catalog/CatalogUnavailable";
import { AnnouncementMarquee } from "@/components/layout/AnnouncementMarquee";
import { BrandStorySection } from "@/components/home/BrandStorySection";
import { CapsuleRestockSection } from "@/components/home/CapsuleRestockSection";
import { CommunitySection } from "@/components/home/CommunitySection";
import { CoreCollectionSection } from "@/components/home/CoreCollectionSection";
import { FeaturedCollectionSection } from "@/components/home/FeaturedCollectionSection";
import { HeroSection } from "@/components/home/HeroSection";
import { ReviewProofSection } from "@/components/home/ReviewProofSection";
import { ReviewTicker } from "@/components/home/ReviewTicker";
import { getStorefrontCatalog } from "@/lib/commerce/catalog";

export default async function HomePage() {
  const catalog = await getStorefrontCatalog();
  if (!catalog) {
    return (
      <main id="main">
        <CatalogUnavailable inline />
        <HeroSection showShopLink={false} />
        <BrandStorySection />
        <CommunitySection />
      </main>
    );
  }

  const featuredProducts = catalog
    .filter((product) => product.featured)
    .slice(0, 6);
  const capsuleProducts = catalog
    .filter((product) => !product.featured)
    .slice(0, 6);

  return (
    <main id="main">
      <HeroSection />
      <AnnouncementMarquee />
      <FeaturedCollectionSection products={featuredProducts} />
      <ReviewTicker />
      <CapsuleRestockSection products={capsuleProducts} />
      <ReviewProofSection />
      <CoreCollectionSection products={catalog} />
      <BrandStorySection />
      <CommunitySection />
    </main>
  );
}
