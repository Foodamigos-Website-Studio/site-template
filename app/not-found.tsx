import { ButtonLink } from "@/components/ui/button-link"

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-5 py-24 md:px-9">
      <p className="text-8xl font-extrabold text-primary sm:text-9xl">404</p>
      <h1 className="text-4xl font-extrabold sm:text-5xl">Diese Seite ist uns durch die Nudeln gerutscht.</h1>
      <ButtonLink href="/" size="lg">
        Zur Startseite
      </ButtonLink>
    </section>
  )
}
