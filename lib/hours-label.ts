// Opening hours as text. A day open from 00:01 to 23:59 is open all day: show "Ganztägig geöffnet", not the raw times.
const ALL_DAY = /^0?0:0[01]\s*[–-]\s*23:59$/

export function hoursLabel(ranges: string[], withUhr = false): string {
  if (ranges.length === 0) return "geschlossen"
  if (ranges.every((range) => ALL_DAY.test(range.trim()))) return "Ganztägig geöffnet"
  const text = ranges.join(", ")
  return withUhr ? `${text} Uhr` : text
}
