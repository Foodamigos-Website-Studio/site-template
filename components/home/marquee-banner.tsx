const ITEMS = [
  { text: "Keine Reservierung", lang: "de" },
  { text: "没有预订", lang: "zh" },
  { text: "Einfach vorbeikommen", lang: "de" },
  { text: "没有预订", lang: "zh" },
]

function Row({ hidden }: { hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden ? true : undefined} className="flex shrink-0 items-center">
      {ITEMS.map((item, index) => (
        <li key={index} lang={item.lang} className="px-5 md:px-8">
          {item.lang === "zh" ? (
            <span className="text-2xl font-bold text-primary md:text-3xl">{item.text}</span>
          ) : (
            <span className="font-display text-3xl font-extrabold tracking-tight text-foreground uppercase md:text-5xl">{item.text}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

export function MarqueeBanner() {
  return (
    <div role="region" aria-label="Keine Reservierung nötig, einfach vorbeikommen" className="overflow-hidden border-y-4 border-black bg-background py-2 whitespace-nowrap select-none">
      <style>{`@keyframes wc-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}.wc-marquee-track{animation:wc-marquee 28s linear infinite}@media (prefers-reduced-motion:reduce){.wc-marquee-track{animation:none}}`}</style>
      <div className="wc-marquee-track flex w-max">
        <Row />
        <Row hidden />
        <Row hidden />
        <Row hidden />
      </div>
    </div>
  )
}
