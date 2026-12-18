/** Format a USD dollar amount with cents shown for smaller non-zero amounts (< $100). */
export function formatUsd(amount: number): string {
  const abs = Math.abs(amount);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: abs > 0 && abs < 100 ? 2 : 0,
    maximumFractionDigits: abs > 0 && abs < 100 ? 2 : 0,
  }).format(amount);
}
