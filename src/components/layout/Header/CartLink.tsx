"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { routes } from "@/config/site";
import { useCartCount } from "@/lib/serverCart";
import styles from "./Header.module.css";

/** Cart icon with the last known number of items in the cart. */
export function CartLink() {
  const count = useCartCount();
  return (
    <Link href={routes.cart} className={styles.cart} aria-label={count ? `Cart, ${count} items` : "Cart"}>
      <ShoppingCart size={24} aria-hidden="true" />
      {count ? (
        <span className={styles.badge} aria-hidden="true">
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </Link>
  );
}
