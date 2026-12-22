import "@/app/order-bar.css"

import { ButtonLink } from "@/components/ui/button-link"
import { ORDER_PATH } from "@/lib/site-links"

// Fixed order bar on phones (up to 767 px); hidden from 768 px on. The page's bottom padding is set on <body> in layout.tsx.
export function MobileOrderBar() {
  return (
    <div data-slot="mobile-order-bar" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background/95 p-3 backdrop-blur md:hidden">
      <ButtonLink href={ORDER_PATH} size="md" className="w-full">
        Jetzt bestellen
      </ButtonLink>
    </div>
  )
}
