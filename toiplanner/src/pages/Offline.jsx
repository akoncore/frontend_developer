import { useI18n } from '../context/I18nContext.jsx';
export default function Offline({ retry }) {
  const { t } = useI18n();
  return (
    <div className="state" role="alert">
      <h1>{t('offlineTitle')}</h1>
      <p>{t('offlineText')}</p>
      <button className="btn" onClick={retry || (() => location.reload())}>
        {t('retry')}
      </button>
    </div>
  );
}
