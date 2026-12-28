import { Link } from 'react-router-dom';

export default function App() {
  return (
    <main className="shell">
      <p className="eyebrow">ElemenHost</p>
      <h1>میزبانی وب حرفه‌ای، امن و قابل اعتماد</h1>
      <p>زیرساخت میزبانی برای Python، Node.js، WordPress و سرورهای اختصاصی.</p>
      <Link className="button" to="/products">
        مشاهده خدمات
      </Link>
    </main>
  );
}
