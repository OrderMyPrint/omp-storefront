import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { PageBanner } from "@/components/layout/PageBanner/PageBanner";
import banner from "@/components/layout/PageBanner/PageBanner.module.css";
import listing from "../listing.module.css";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

/** SF-CART-01 · Cart. */
export default function CartPage() {
  return (
    <>
      <PageBanner
        crumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]}
        overline="Checkout"
        title="Your cart"
        tone="berry"
        size="compact"
      />
      <div className={banner.body}>
        <div className={`container ${listing.page}`}>
          <CartView />
        </div>
      </div>
    </>
  );
}
