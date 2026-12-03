import { useState } from 'react';
import { Link } from 'react-router-dom';
import RestaurantCard from '../components/RestaurantCard.jsx';
import { Async, Badge, Empty, Input, Select, formValues } from '../components/ui.jsx';
import { CITIES } from '../../shared/catalog.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { bookingStatus } from '../domain/booking.js';
import { formatDate, isPhone } from '../domain/validation.js';
import { useAction } from '../hooks/useAction.js';
import { useAsync } from '../hooks/useAsync.js';
import { useDashboard } from '../hooks/useDashboard.js';
import { profiles } from '../services/app.js';
import { fetchRestaurants } from '../services/restaurants.js';
export default function Profile() {
  const { t, te } = useI18n();
  const { user } = useAuth();
  const { favorites } = useFavorites();
  const info = useAsync(() => profiles.get(user.uid), [user.uid]);
  const favs = useAsync(
    (s) =>
      favorites.length ? fetchRestaurants(`ids=${favorites.join(',')}&size=48`, s) : { items: [] },
    [favorites.join()],
  );
  const activity = useDashboard();
  const [run, busy] = useAction(info.reload);
  const [error, setError] = useState('');
  const save = (e) => {
    const v = formValues(e);
    if (v.phone && !isPhone(v.phone)) return setError(te('phone'));
    setError('');
    return run(async () => profiles.save(user.uid, { ...(await profiles.get(user.uid)), ...v }));
  };
  return (
    <>
      <h1>{t('profile')}</h1>
      <section className="card">
        <h2>{t('account')}</h2>
        <p>
          <b>{user.name}</b> · {user.email}
        </p>
        <Async state={info}>
          {(p) => (
            <form className="filters" onSubmit={save}>
              <Input label={t('phone')} name="phone" defaultValue={p.phone} error={error} />
              <Select
                label={t('city')}
                name="city"
                defaultValue={p.city}
                options={[['', '—'], ...Object.keys(CITIES).map((c) => [c, c])]}
              />
              <button className="btn" disabled={busy}>
                {t('save')}
              </button>
            </form>
          )}
        </Async>
      </section>
      <h2>{t('favorites')}</h2>
      <Async state={favs}>
        {(d) =>
          d.items.length ? (
            <div className="grid">
              {d.items.map((r) => (
                <RestaurantCard key={r.id} r={r} />
              ))}
            </div>
          ) : (
            <Empty />
          )
        }
      </Async>
      <h2>{t('activity')}</h2>
      <Async state={activity}>
        {(list) =>
          list.length ? (
            <ul className="card list">
              {list.flatMap((p) => [
                <li key={p.id}>
                  <Link to={`/projects/${p.id}`}>{p.title}</Link> · {formatDate(p.date)}
                </li>,
                ...p.bookings.map((b) => (
                  <li key={b.id}>
                    <Link to={`/bookings/${b.id}`}>{b.restaurantName}</Link>{' '}
                    <Badge>{t(`b.${bookingStatus(b)}`)}</Badge>
                  </li>
                )),
              ])}
            </ul>
          ) : (
            <Empty />
          )
        }
      </Async>
    </>
  );
}
