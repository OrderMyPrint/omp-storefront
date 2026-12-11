import type { Metadata } from "next";
import { ProductBrowser } from "@/components/catalogue/ProductBrowser/ProductBrowser";
import { Handshake, Receipt } from "lucide-react";
import { BannerChip, BannerChips, PageBanner } from "@/components/layout/PageBanner/PageBanner";
import banner from "@/components/layout/PageBanner/PageBanner.module.css";
import { routes } from "@/config/site";
import { getCategories, getProducts } from "@/lib/catalogue";
import styles from "../listing.module.css";

export const metadata: Metadata = {
  title: "All products",
  description:
    "Visiting cards, letter pads, envelopes, brochures, stickers, DTF transfers and corporate T-shirts — every one configurable online.",
};

export const revalidate = 60;

const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const count = (n: number) => words[n] ?? String(n);
const plural = (n: number, one: string, many: string) => `${count(n)} ${n === 1 ? one : many}`;

/** SF-PLP-01 · All products with filters. */
export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const usedCategories = new Set(products.map((product) => product.category)).size;
  const families = plural(products.length, "product family", "product families");
  const lead = `${families.charAt(0).toUpperCase()}${families.slice(1)} across ${plural(usedCategories, "category", "categories")} — every one configurable online.`;

  return (
    <>
      <PageBanner
        crumbs={[{ label: "Home", href: "/" }, { label: "All products" }]}
        overline="Shop"
        title="All products"
        lead={lead}
        tone="ink"
        size="compact"
      >
        <BannerChips>
          <BannerChip icon={<Receipt size={16} aria-hidden="true" />}>GST invoice with every order</BannerChip>
          <BannerChip href={routes.quote} icon={<Handshake size={16} aria-hidden="true" />}>
            Bulk &amp; corporate quotes
          </BannerChip>
        </BannerChips>
      </PageBanner>
      <div className={banner.body}>
        <div className={`container ${styles.page}`}>
          <ProductBrowser products={products} categories={categories} />
        </div>
      </div>
    </>
  );
}
