import { Link, useNavigate } from 'react-router-dom';
import { CITIES } from '../../shared/catalog.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import { Async, Input, Select, formValues } from '../components/ui.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { fetchRestaurants } from '../services/restaurants.js';
export default function Home() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { favorites } = useFavorites();
  const top = useAsync((s) => fetchRestaurants('sort=rating&size=3', s), ['top']);
  const submit = (e) => {
    const v = formValues(e);
    navigate(`/restaurants?${new URLSearchParams(Object.entries(v).filter(([, x]) => x))}`);
  };
  return (
    <>
      <section className="hero">
        <h1>{t('heroTitle')}</h1>
        <p>{t('heroText')}</p>
        <div className="row">
          <Link className="btn gold" to="/dashboard">
            {t('start')}
          </Link>
          <Link className="btn light" to="/profile">
            {t('favorites')} ({favorites.length})
          </Link>
        </div>
        <form className="card filters" onSubmit={submit}>
          <Select
            label={t('city')}
            name="city"
            options={[['', t('all')], ...Object.keys(CITIES).map((c) => [c, c])]}
          />
          <Input label={t('date')} name="date" type="date" />
          <Input label={t('guests')} name="guests" type="number" min="1" />
          <button className="btn">{t('search')}</button>
        </form>
      </section>
      <h2>{t('restaurants')}</h2>
      <Async state={top}>
        {(d) => (
          <div className="grid">
            {d.items.map((r) => (
              <RestaurantCard key={r.id} r={r} />
            ))}
          </div>
        )}
      </Async>
      <h2>{t('how')}</h2>
      <ol className="grid steps">
        {[1, 2, 3, 4].map((n) => (
          <li key={n} className="card">
            <b>{n}</b>
            {t(`step${n}`)}
          </li>
        ))}
      </ol>
    </>
  );
}
