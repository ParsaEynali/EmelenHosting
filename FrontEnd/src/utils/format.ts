export function formatNumber(value: number | string) {
  return Number(value).toLocaleString('fa-IR');
}

export function formatPrice(value: number | string, currency = 'IRT') {
  const suffix = currency === 'IRT' ? 'تومان' : currency;
  return `${formatNumber(value)} ${suffix}`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(
    new Date(value),
  );
}

export function resourceValue(value: number | string) {
  return Number(value) > 0 ? formatNumber(value) : 'تعیین می‌شود';
}
