import { Link } from 'react-router-dom';
import type { Product } from '../types';

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="card product-card">
      <span className="card-kicker">سرویس میزبانی</span>
      <h3>{product.nameFa}</h3>
      <p>{product.descriptionFa}</p>
      <ul className="feature-list">
        {product.features.slice(0, 3).map((feature) => (
          <li key={feature.label}>
            <span>{feature.label}</span>
            <strong>{feature.value}</strong>
          </li>
        ))}
      </ul>
      <Link
        className="button button-secondary"
        to={`/products/${product.slug}`}
      >
        مشاهده پلن‌ها
      </Link>
    </article>
  );
}
