// A dish page (F-TP) at /tags/{slug}, like the coupons page (components/seo/seo-page-route.tsx): one h1, the copy, the
// dish's items from the menu, the calls to action the site's modules allow and the FAQ (FaqBlock, FAQPage JSON-LD).
// Texts from the site API (Max writes them). Unstyled on purpose: style it like the site, keep the data and the links.
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

import { FaqBlock } from "@/components/seo/faq-block"
import { PRODUCTION_DEPLOYMENT, SITE_LANGUAGE } from "@/lib/config"
import { formatPrice } from "@/lib/format"
import { pageMetadata } from "@/lib/seo"
import { getMenu, getProject, getTagPage, getTagPages, type TagPage } from "@/lib/studio-api"
import { PREVIEW_TAG_SLUG, previewTagPage } from "@/lib/tag-page-preview"
import { menuImageAllowed, type TagCta, type TagPageLabels, tagPageCtas, tagPageLabels, tagPageListed, tagPath, type TagProduct, tagProducts } from "@/lib/tag-pages"

type TagPageProps = { params: Promise<{ slug: string }> }

export function TagPageView({ page, products, ctas, labels, language }: { page: TagPage; products: readonly TagProduct[]; ctas: readonly TagCta[]; labels: TagPageLabels; language: string }) {
  return (
    <article data-slot="tag-page" data-slug={page.slug}>
      <h1 className="break-words">{page.title}</h1>
      {page.paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
      {ctas.length > 0 ? (
        <ul data-slot="tag-page-ctas">
          {ctas.map((cta) => (
            <li key={cta.key}>
              {cta.key === "order_online" ? (
                // A plain link, as on the home: /menu is the online shop's (proxy.ts), and next/link would prefetch it on
                // hover or in view, which sets the shop's storefront_* cookies before a cookie choice (TP.QF0.7 DW7).
                <a href={cta.href} data-cta={cta.key}>
                  {cta.label}
                </a>
              ) : (
                <Link href={cta.href} data-cta={cta.key}>
                  {cta.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {products.length > 0 ? (
        <section data-slot="tag-page-items">
          <h2>{labels.menuItems}</h2>
          <ul>
            {products.map((product, index) => (
              <li key={product.id} data-slot="menu-item">
                {menuImageAllowed(product.image_url) ? (
                  <Image src={product.image_url} alt={product.name} width={400} height={400} sizes="(max-width: 640px) 100vw, 400px" loading={index === 0 ? "eager" : "lazy"} />
                ) : null}
                <span>{product.name}</span>
                {product.price !== null ? <span>{formatPrice(product.price, product.currency, language)}</span> : null}
                {product.description ? <p>{product.description}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <FaqBlock items={page.faq} heading={labels.faq} />
    </article>
  )
}

/** /tags/preview outside production: the fixture v0 styles the dish page on (lib/tag-page-preview.ts). */
function servesPreview(slug: string): boolean {
  return !PRODUCTION_DEPLOYMENT && slug === PREVIEW_TAG_SLUG
}

/**
 * A slug the cached live list doesn't have: read the list and the page past the cache before answering 404. The home
 * links what the fresh list has (SiteFaq), so a page that just went live opens from its link at once (TP.QF0.7 DW4).
 */
async function freshTagPage(slug: string): Promise<TagPage | null> {
  const pages = await getTagPages(SITE_LANGUAGE, { fresh: true })
  if (!pages?.some((listed) => listed.slug === slug)) return null
  return getTagPage(slug, SITE_LANGUAGE, { fresh: true })
}

export async function generateTagPageMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { slug } = await params
  if (servesPreview(slug)) {
    const [project, menu] = await Promise.all([getProject(), getMenu()])
    const page = previewTagPage(project, menu, SITE_LANGUAGE)
    const metadata = await pageMetadata({ title: page.metaTitle, description: page.metaDescription, path: tagPath(page.slug) })
    return { ...metadata, robots: { index: false, follow: false, googleBot: { index: false, follow: false } } }
  }
  const [cached, pages] = await Promise.all([getTagPage(slug), getTagPages()])
  const page = tagPageListed(pages, slug) ? cached : await freshTagPage(slug)
  if (!page) return {}
  return pageMetadata({ title: page.metaTitle, description: page.metaDescription, path: tagPath(page.slug) })
}

/**
 * An unknown slug, a draft or a removed dish is the site's 404 page: the site API answers 404 for all three, and the
 * live list (GET /tag-pages) no longer has them. With the site API down, the cached page stays. Outside production,
 * /tags/preview is the fixture (it wins over a site API page with that slug); in production "preview" is an ordinary
 * slug.
 */
export async function TagPageRoute({ params }: TagPageProps) {
  const { slug } = await params
  if (servesPreview(slug)) {
    const [project, menu] = await Promise.all([getProject(), getMenu()])
    const page = previewTagPage(project, menu, SITE_LANGUAGE)
    return (
      <TagPageView
        page={page}
        products={tagProducts(menu, page.productIds)}
        ctas={tagPageCtas(project, menu, SITE_LANGUAGE)}
        labels={tagPageLabels(SITE_LANGUAGE)}
        language={SITE_LANGUAGE}
      />
    )
  }
  const [cached, pages, project, menu] = await Promise.all([getTagPage(slug), getTagPages(), getProject(), getMenu()])
  const page = tagPageListed(pages, slug) ? cached : await freshTagPage(slug)
  if (!page) notFound()
  return (
    <TagPageView
      page={page}
      products={tagProducts(menu, page.productIds)}
      ctas={tagPageCtas(project, menu, SITE_LANGUAGE)}
      labels={tagPageLabels(SITE_LANGUAGE)}
      language={SITE_LANGUAGE}
    />
  )
}
