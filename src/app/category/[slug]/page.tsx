import type { Metadata } from "next";
import { Clock, Receipt, Tag } from "lucide-react";
import { CatalogueImage } from "@/components/catalogue/CatalogueImage";
import { ProductBrowser } from "@/components/catalogue/ProductBrowser/ProductBrowser";
import { BannerChip, BannerChips, PageBanner } from "@/components/layout/PageBanner/PageBanner";
import banner from "@/components/layout/PageBanner/PageBanner.module.css";
import { CtaBand } from "@/components/ui/CtaBand/CtaBand";
import { routes } from "@/config/site";
import { getCategories, getCategory, getProducts, redirectOrNotFound } from "@/lib/catalogue";
import styles from "../../listing.module.css";

type Params = { params: Promise<{ slug: string }> };

export const revalidate = 60;

export async function generateStaticParams() {
  return (await getCategories()).map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  return category ? { title: category.name, description: category.lead } : {};
}

/** Lowest and highest turnaround across a set of "a–b" ranges. */
function turnaroundRange(ranges: string[]): string {
  const numbers = ranges.flatMap((range) => range.split("–").map(Number));
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  return min === max ? `${min}` : `${min}–${max}`;
}

/** SF-CAT-01 · Category page (one template for all four categories). */
export default async function CategoryPage({ params }: Params) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return redirectOrNotFound(`/category/${slug}`);

  const [allProducts, categories] = await Promise.all([getProducts(), getCategories()]);
  const items = allProducts.filter((product) => product.category === category.slug);
  const cheapest = items.length
    ? items.reduce((low, product) => (product.startingPrice < low.startingPrice ? product : low))
    : null;

  return (
    <>
      <PageBanner
        crumbs={[
          { label: "Home", href: "/" },
          { label: "All products", href: routes.products },
          { label: category.name },
        ]}
        overline="Category"
        title={category.name}
        lead={category.lead}
        tone="ocean"
        media={<CatalogueImage src={category.image} alt="" fill priority sizes="(max-width: 959px) 1px, 520px" />}
      >
        <BannerChips>
          {cheapest ? (
            <>
              <BannerChip icon={<Tag size={16} aria-hidden="true" />}>From {cheapest.fromPrice}</BannerChip>
              <BannerChip icon={<Clock size={16} aria-hidden="true" />}>
                Ready to ship in {turnaroundRange(items.map((product) => product.turnaround))} working days
              </BannerChip>
            </>
          ) : null}
          <BannerChip icon={<Receipt size={16} aria-hidden="true" />}>GST invoice included</BannerChip>
        </BannerChips>
      </PageBanner>
      <div className={banner.body}>
      <div className={`container ${styles.page}`}>
        <ProductBrowser products={allProducts} categories={categories} initialCategory={category.slug} />

        <CtaBand
          title={category.bulkPrompt.title}
          detail={category.bulkPrompt.detail}
          cta="Request a bulk quote"
          href={routes.quote}
        />

        <section className={styles.about} aria-labelledby="about-category">
          <h2 id="about-category" className="t-h4">
            About our {category.name.toLowerCase()}
          </h2>
          <p className="t-body-m">{category.about}</p>
        </section>
      </div>
      </div>
    </>
  );
}
