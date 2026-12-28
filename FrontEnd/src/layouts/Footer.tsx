import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Link className="logo logo-light" to="/">
            <span className="logo-mark">E</span>
            <span>ElemenHost</span>
          </Link>
          <p>
            زیرساخت حرفه‌ای میزبانی وب و سرور برای پروژه‌های ایرانی و
            بین‌المللی.
          </p>
        </div>
        <div>
          <h3>دسترسی سریع</h3>
          <Link to="/products">محصولات</Link>
          <Link to="/plans/compare">مقایسه پلن‌ها</Link>
          <Link to="/blog">وبلاگ</Link>
          <Link to="/faq">سؤالات متداول</Link>
        </div>
        <div>
          <h3>اطلاعات قانونی</h3>
          <Link to="/terms">قوانین و مقررات</Link>
          <Link to="/privacy">سیاست حفظ حریم خصوصی</Link>
          <Link to="/contact">تماس با ما</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        © ElemenHost — تمامی حقوق محفوظ است.
      </div>
    </footer>
  );
}
