const labels: Record<string, string> = {
  PENDING: 'در انتظار',
  PAID: 'پرداخت شده',
  ACTIVE: 'فعال',
  CANCELLED: 'لغو شده',
  COMPLETED: 'تکمیل شده',
  SUSPENDED: 'معلق',
  OPEN: 'باز',
  ANSWERED: 'پاسخ داده شده',
  CLOSED: 'بسته',
  LOW: 'کم',
  NORMAL: 'عادی',
  HIGH: 'زیاد',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`status status-${status.toLowerCase()}`}>
      {labels[status] ?? status}
    </span>
  );
}
