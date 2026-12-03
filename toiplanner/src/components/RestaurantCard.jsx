import { Link } from 'react-router-dom';
import { useFavorites } from '../context/FavoritesContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { formatTenge } from '../domain/money.js';
export const Cover = ({ r }) => (
  <div className="cover" style={{ '--hue': r.hue }} aria-hidden="true">
    <span>{r.name[0]}</span>
    <em>DEMO</em>
  </div>
);
export default function RestaurantCard({ r }) {
  const { t } = useI18n();
  const { favorites, toggle, compare, toggleCompare } = useFavorites();
  const fav = favorites.includes(r.id);
  return (
    <article className="card restaurant">
      <Link to={`/restaurants/${r.id}`}>
        <Cover r={r} />
        <h3>{r.name}</h3>
      </Link>
      <p className="muted">
        {r.city}, {r.district}
      </p>
      <p>
        <b>{formatTenge(r.pricePerGuest)}</b> {t('perGuest')} · {t('capacity')}: {r.capacity}
      </p>
      <p className="muted">
        ★ {r.rating} · {r.reviews} {t('reviews')}
      </p>
      <div className="row">
        <button
          className={`btn ghost ${fav ? 'on' : ''}`}
          aria-pressed={fav}
          onClick={() => toggle(r.id)}
        >
          {fav ? '♥' : '♡'} {t('favorite')}
        </button>
        <label className="check">
          <input
            type="checkbox"
            checked={compare.includes(r.id)}
            onChange={() => toggleCompare(r.id)}
          />
          {t('compare')}
        </label>
      </div>
    </article>
  );
}
