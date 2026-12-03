import { Link } from 'react-router-dom';
import { useI18n } from '../context/I18nContext.jsx';
export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="state">
      <h1>404</h1>
      <p>{t('notFound')}</p>
      <Link className="btn" to="/">
        {t('home')}
      </Link>
    </div>
  );
}
