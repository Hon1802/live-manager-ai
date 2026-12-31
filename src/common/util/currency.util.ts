const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export const formatVnd = (value: number): string => vndFormatter.format(value);

/** Compact VND, e.g. 41.200.000 -> "41,2 tr ₫" */
export const formatVndCompact = (value: number): string => {
  if (Math.abs(value) >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2).replace(".", ",")} tỷ ₫`;
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(".", ",")} tr ₫`;
  return formatVnd(value);
};
