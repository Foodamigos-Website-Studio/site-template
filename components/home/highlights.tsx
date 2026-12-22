import Image from "next/image"

import { Reveal } from "@/components/ui/reveal"
import { ORDER_PATH } from "@/lib/site-links"
import { getMenu, type MenuProduct } from "@/lib/studio-api"

const price = (value: number, currency: string) => new Intl.NumberFormat("de-DE", { style: "currency", currency }).format(value)

function pickProducts(products: MenuProduct[]) {
  const seen = new Set<number>()
  return products.filter((p) => {
    if (!p.image_url || p.price == null || seen.has(p.id)) return false
    seen.add(p.id)
    return true
  })
}

export async function Highlights() {
  const menu = await getMenu()
  const company = menu?.companies[0]
  if (!company) return null
  const categories = company.menus.flatMap((m) => m.categories)
  const popular = categories.find((c) => c.name.toLowerCase().includes("beliebt"))
  const products = pickProducts([...(popular?.products ?? []), ...categories.flatMap((c) => c.products)]).slice(0, 4)
  if (products.length === 0) return null
  const currency = company.currency || menu?.currency || "EUR"

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-9 md:py-24">
      <Reveal>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="text-4xl font-extrabold sm:text-6xl">Unsere Lieblinge</h2>
          <a href={ORDER_PATH} className="font-bold text-primary underline-offset-4 hover:underline">
            Alle Gerichte ansehen
          </a>
        </div>
      </Reveal>
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product, index) => (
          <li key={product.id}>
            <Reveal delay={index * 90} className="h-full">
              <a
                href={ORDER_PATH}
                className="group block h-full overflow-hidden rounded-lg border-2 border-line bg-background transition-all duration-200 hover:-translate-y-1 hover:border-primary hover:shadow-[0_18px_40px_-20px_rgb(0_0_0/0.4)]"
              >
                <div className="relative aspect-square overflow-hidden bg-soft">
                  <Image
                    src={product.image_url as string}
                    alt={product.name}
                    fill
                    unoptimized
                    sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-start justify-between gap-3 p-4">
                  <h3 className="font-sans text-lg leading-snug font-bold tracking-normal">{product.name}</h3>
                  <span className="rounded-lg bg-primary px-2.5 py-1 text-sm font-bold whitespace-nowrap text-background">
                    {price(product.price as number, currency)}
                  </span>
                </div>
              </a>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}
