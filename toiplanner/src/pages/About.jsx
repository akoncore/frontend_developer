import { useI18n } from '../context/I18nContext.jsx';
export default function About() {
  const { t } = useI18n();
  return (
    <section className="card narrow">
      <h1>{t('about')}</h1>
      <p>{t('aboutText')}</p>
      <p>{t('catalogDemo')}</p>
      <p className="muted">{t('notDone')}</p>
    </section>
  );
}
