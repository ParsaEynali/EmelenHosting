import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { HostingService } from '../../types';
import { formatDate } from '../../utils/format';

export default function ServicesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['services'],
    queryFn: async () =>
      (await api.get<{ services: HostingService[] }>('/account/services/mine'))
        .data,
  });
  return (
    <div>
      <Seo
        title="سرویس‌های من"
        description="مشاهده سرویس‌های میزبانی فعال شما."
        path="/account/services"
      />
      <div className="page-heading">
        <div>
          <h1>سرویس‌های من</h1>
          <p>سرویس‌های ساخته‌شده از سفارش‌های شما.</p>
        </div>
        <Link className="button" to="/products">
          سرویس جدید
        </Link>
      </div>
      {isLoading && <p>در حال دریافت سرویس‌ها...</p>}
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="grid grid-2">
        {data?.services.map((service) => (
          <article className="card" key={service.id}>
            <div className="plan-heading">
              <h2>{service.productName}</h2>
              <StatusBadge status={service.status} />
            </div>
            <p>
              <strong>پلن:</strong> {service.planName}
            </p>
            <p>
              <strong>دامنه:</strong> {service.domain ?? 'تعیین می‌شود'}
            </p>
            <small>ثبت شده در {formatDate(service.createdAt)}</small>
            {service.status === "ACTIVE" && <a className="button" href={`/service/${service.id}`} target="_blank" rel="noopener noreferrer">ورود به فضای اختصاصی ↗</a>}
          </article>
        ))}
      </div>
      {data && !data.services.length && (
        <div className="card empty-state">
          هنوز سرویسی برای شما ساخته نشده است.
        </div>
      )}
    </div>
  );
}
