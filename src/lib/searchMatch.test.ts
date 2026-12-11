import { describe, expect, it } from "vitest";
import { getProduct, products } from "@/data/catalogue";
import { productNamedIn, selectionQuery, selectionsFromParams, selectionsFromSearch } from "@/lib/searchMatch";

const product = (slug: string) => {
  const found = getProduct(slug);
  if (!found) throw new Error(`missing product ${slug}`);
  return found;
};

describe("productNamedIn", () => {
  it("finds the product whose whole name is in the search", () => {
    expect(productNamedIn("Matte lamination visiting card", products)?.slug).toBe("visiting-cards");
    expect(productNamedIn("brochure", products)?.slug).toBe("brochures");
  });

  it("prefers the longer name when two names fit", () => {
    expect(productNamedIn("dtf stickers", products)?.slug).toBe("dtf-stickers");
    expect(productNamedIn("stickers", products)?.slug).toBe("stickers");
  });

  it("finds nothing when only part of a name is there", () => {
    expect(productNamedIn("matte lamination", products)).toBeNull();
    expect(productNamedIn("corporate", products)).toBeNull();
  });
});

describe("selectionsFromSearch", () => {
  const vc = product("visiting-cards");

  it("picks matte lamination as the finish, not a matte paper", () => {
    expect(selectionsFromSearch("Matte lamination visiting card", vc)).toEqual({ finish: "matte" });
    expect(selectionsFromSearch("laminated matte visiting cards", vc)).toEqual({ finish: "matte" });
  });

  it("picks several options from one search", () => {
    expect(selectionsFromSearch("double sided rounded visiting cards", vc)).toEqual({
      sides: "double",
      corners: "rounded",
    });
    expect(selectionsFromSearch("kraft single side soft touch cards", vc)).toEqual({
      paper: "kraft-350",
      sides: "single",
      finish: "soft-touch",
    });
    expect(selectionsFromSearch("visiting cards with no lamination", vc)).toEqual({ finish: "none" });
  });

  it("does not guess when a word fits several options", () => {
    expect(selectionsFromSearch("matte visiting cards", vc)).toEqual({});
    expect(selectionsFromSearch("square visiting cards", vc)).toEqual({});
    expect(selectionsFromSearch("visiting cards", vc)).toEqual({});
  });

  it("can pick several choices of a multi step, never unavailable ones", () => {
    const tee = product("corporate-t-shirts");
    const picked = selectionsFromSearch("front and back sleeve t-shirts", tee);
    expect(picked.locations).toEqual(["front", "back"]);
  });
});

describe("selection links", () => {
  const vc = product("visiting-cards");

  it("round-trips through the product page URL", () => {
    const query = selectionQuery({ finish: "matte", corners: "rounded" });
    expect(query).toBe("?finish=matte&corners=rounded");
    expect(selectionsFromParams(new URLSearchParams(query), vc.steps)).toEqual({ finish: "matte", corners: "rounded" });
  });

  it("drops unknown steps, unknown choices and unavailable choices", () => {
    const params = new URLSearchParams("finish=glitter&corners=rounded&utm_source=x");
    expect(selectionsFromParams(params, vc.steps)).toEqual({ corners: "rounded" });
    const tee = product("corporate-t-shirts");
    expect(selectionsFromParams(new URLSearchParams("locations=front,sleeve"), tee.steps)).toEqual({
      locations: ["front"],
    });
    expect(selectionQuery({})).toBe("");
  });
});
