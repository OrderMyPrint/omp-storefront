import type { Metadata } from "next";
import { About } from "@/components/about/About";
import { getPage } from "@/lib/content";

const DESCRIPTION =
  "Order My Print — premium and professional printing for individuals, businesses and corporate teams across India.";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("/about");
  return {
    title: page?.seo.title ? { absolute: page.seo.title } : "About us",
    description: page?.seo.description ?? DESCRIPTION,
    robots: page?.seo.noindex ? { index: false } : undefined,
  };
}

/** SF-ABOUT · About us. Admin content (title, lead, story, call to action) when published; built-in otherwise. */
export default async function AboutPage() {
  const page = await getPage("/about");
  return <About page={page} />;
}
