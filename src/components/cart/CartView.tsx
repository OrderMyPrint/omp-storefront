"use client";

import { CatalogueImage } from "@/components/catalogue/CatalogueImage";
import Link from "next/link";
import { useEffect, useState } from "react";
import { RefreshCw, ShoppingCart, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert/Alert";
import { Button } from "@/components/ui/Button/Button";
import { PreLaunchNotice } from "@/components/ui/PreLaunchNotice/PreLaunchNotice";
import { routes } from "@/config/site";
import { clearLegacyCart, pruneArtworkNotes, useArtworkNotes, useLegacyCart } from "@/lib/cart";
import { formatINR, formatQuantity } from "@/lib/format";
import { refreshCart, removeCartItem, useServerCart, type CartLine } from "@/lib/serverCart";
import { CouponBox } from "./CouponBox";
import styles from "./CartView.module.css";

const money = (value: string | null | undefined) => formatINR(Number(value ?? 0));

function quantityText(line: CartLine) {
  const quantity = line.price?.quantity ?? line.spec?.quantity ?? null;
  if (quantity === null || !line.spec) return null;
  return `${formatQuantity(quantity)} ${quantity === 1 ? line.spec.unit.one : line.spec.unit.many}`;
}

function optionText(line: CartLine) {
  const options = (line.spec?.options ?? []).map(
    (option) => `${option.label}: ${option.choices.map((choice) => choice.label).join(", ")}`,
  );
  const sizes = line.spec?.sizes;
  if (sizes)
    options.push(
      `Sizes: ${Object.entries(sizes)
        .filter(([, count]) => count > 0)
        .map(([size, count]) => `${size} × ${count}`)
        .join(", ")}`,
    );
  return options;
}

/** SF-CART-01 · Cart, kept and priced by the server, with the coupon box (Figma "Coupon Box"). */
export function CartView() {
  const state = useServerCart();
  const notes = useArtworkNotes();
  const legacy = useLegacyCart();
  const [removing, setRemoving] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [checkoutTried, setCheckoutTried] = useState(false);
  const cart = state.cart;

  const lineIds = cart?.items.map((line) => line.id).join(",");
  useEffect(() => {
    if (lineIds !== undefined) pruneArtworkNotes(lineIds ? lineIds.split(",") : []);
  }, [lineIds]);

  const remove = async (id: string) => {
    setRemoving(id);
    setActionError(null);
    try {
      await removeCartItem(id);
    } catch (error) {
      setActionError((error as Error).message);
    } finally {
      setRemoving(null);
    }
  };

  const legacyNotice = legacy.length ? (
    <Alert tone="info" title="Add your earlier items again" className={styles.legacy}>
      Our cart now checks prices live, so items saved before couldn&apos;t be carried over. Open each one to add it
      again:{" "}
      {legacy.map((item, index) => (
        <span key={item.id}>
          {index ? ", " : null}
          <Link href={routes.product(item.slug)}>{item.name}</Link>
        </span>
      ))}
      .{" "}
      <button type="button" className={`t-label-s ${styles.dismiss}`} onClick={clearLegacyCart}>
        Dismiss
      </button>
    </Alert>
  ) : null;

  if (!cart) {
    if (state.status === "error") {
      return (
        <div className={styles.stack}>
          {legacyNotice}
          <Alert tone="error" title="Your cart didn't load">
            {state.message}
          </Alert>
          <Button variant="secondary" icon={RefreshCw} onClick={() => void refreshCart()}>
            Try again
          </Button>
        </div>
      );
    }
    return <p className="t-body-m">Loading your cart…</p>;
  }

  if (!cart.items.length) {
    return (
      <div className={styles.stack}>
        {legacyNotice}
        <div className={styles.empty}>
          <ShoppingCart size={40} aria-hidden="true" />
          <h2 className="t-h3">Your cart is empty</h2>
          <p className="t-body-m">Configure a product to see its price, then add it here.</p>
          <Button href={routes.products} variant="primary">
            Browse products
          </Button>
        </div>
      </div>
    );
  }

  const rates = [
    ...new Set(cart.items.flatMap((line) => (line.price ? [String(Number(line.price.gstRate))] : []))),
  ].join(" / ");
  const pendingArtwork = cart.items.filter((line) => {
    const note = notes[line.id];
    return !note || note.mode === "later" || !note.files.length;
  }).length;
  const changed = cart.items.filter((line) => line.priceChanged).length;
  const discount = Number(cart.discount);

  return (
    <div className={styles.stack}>
      {legacyNotice}
      {changed ? (
        <Alert tone="warning" title={`Price updated for ${changed} ${changed === 1 ? "item" : "items"}`}>
          Prices are checked live; the amounts below are the current ones.
        </Alert>
      ) : null}
      {actionError || state.status === "error" ? (
        <Alert tone="error" title="That didn't work" live>
          {actionError ?? (state.status === "error" ? state.message : null)}
        </Alert>
      ) : null}

      <div className={styles.layout}>
        <ul className={styles.items} aria-label="Items in your cart">
          {cart.items.map((line) => {
            const note = notes[line.id];
            const name = line.product?.name ?? "Product no longer available";
            return (
              <li key={line.id} className={styles.item}>
                <div className={styles.thumb}>
                  <CatalogueImage src={line.product?.imageUrl} alt="" fill sizes="120px" />
                </div>
                <div className={styles.detail}>
                  <h2 className="t-h5">
                    {line.product ? <Link href={routes.product(line.product.slug)}>{name}</Link> : name}
                  </h2>
                  {quantityText(line) ? <p className="t-label-m">{quantityText(line)}</p> : null}
                  <ul className={`t-body-xs ${styles.options}`}>
                    {optionText(line).map((option) => (
                      <li key={option}>{option}</li>
                    ))}
                  </ul>
                  {line.problem ? (
                    <p className={`t-body-xs ${styles.warn}`}>{line.problem}</p>
                  ) : (
                    <p className={`t-body-xs ${note?.mode === "now" && note.files.length ? styles.ok : styles.warn}`}>
                      {note?.mode === "now" && note.files.length
                        ? `Artwork: ${note.files.join(" · ")}`
                        : "Artwork: upload after checkout"}
                    </p>
                  )}
                </div>
                <div className={styles.price}>
                  <div>
                    <p className="t-price-m">{line.price ? money(line.price.subtotal) : "—"}</p>
                    <p className="t-body-xs">excl. GST</p>
                  </div>
                  <button
                    type="button"
                    className={`t-label-s ${styles.remove}`}
                    onClick={() => void remove(line.id)}
                    disabled={removing === line.id}
                  >
                    <Trash2 size={16} aria-hidden="true" /> {removing === line.id ? "Removing…" : "Remove"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className={styles.summary} aria-labelledby="order-summary">
          <h2 id="order-summary" className="t-h4">
            Order summary
          </h2>
          <dl className={styles.lines}>
            <div>
              <dt className="t-body-m">Items ({cart.items.length})</dt>
              <dd className="t-label-l">{money(cart.subtotal)}</dd>
            </div>
            {discount > 0 && cart.coupon ? (
              <div className={styles.discount}>
                <dt className="t-body-m">Discount ({cart.coupon.code})</dt>
                <dd className="t-label-l">− {money(cart.discount)}</dd>
              </div>
            ) : null}
            <div>
              <dt className="t-body-m">GST{rates ? ` (${rates}%)` : ""}</dt>
              <dd className="t-label-l">{money(cart.gst)}</dd>
            </div>
            <div>
              <dt className="t-body-m">Delivery</dt>
              <dd className="t-body-m">Calculated at checkout</dd>
            </div>
          </dl>
          <CouponBox coupon={cart.coupon} />
          <div className={styles.total}>
            <span className="t-h5">Total</span>
            <span className="t-price-l">
              <span key={cart.total} className={styles.totalValue}>
                {money(cart.total)}
              </span>
            </span>
          </div>
          <p className="t-body-xs">
            Prices and GST are worked out by our server. Delivery is added at checkout, where you&apos;ll see the final
            amount before paying.
          </p>
          {pendingArtwork ? (
            <Alert
              tone="warning"
              title={`${pendingArtwork} ${pendingArtwork === 1 ? "item needs" : "items need"} artwork`}
            >
              You can upload it after checkout. Printing starts once artwork is approved.
            </Alert>
          ) : null}
          <Button variant="accent" fullWidth onClick={() => setCheckoutTried(true)} disabled={!cart.canCheckout}>
            Proceed to checkout
          </Button>
          {checkoutTried ? <PreLaunchNotice action="checkout" /> : null}
          <Button href={routes.products} variant="ghost" fullWidth>
            Continue shopping
          </Button>
        </aside>
      </div>
    </div>
  );
}
