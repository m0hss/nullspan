export function formatPct(rate: number) {
  return `${(rate * 100).toFixed(2)}%`
}

export function formatUsd(n: number) {
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
