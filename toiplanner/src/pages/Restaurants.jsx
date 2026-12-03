import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CITIES, CUISINES, EVENT_TYPES } from '../../shared/catalog.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import { Async, Empty, Input, Select } from '../components/ui.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { fetchRestaurants } from '../services/restaurants.js';

export default function Restaurants() {
  const { t } = useI18n();
  const { compare } = useFavorites();
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const [text, setText] = useState(get('q'));
  const debounced = useDebounce(text);
  const urlQ = get('q');
  const written = useRef(urlQ);

  const set = (key, value, replace = false) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== 'page') next.delete('page');
        if (key === 'city') next.delete('district');
        return next;
      },
      { replace },
    );

  // URL ↔ іздеу өрісі: «артқа» батырмасы өрісті де қайтарады.
  useEffect(() => {
    if (urlQ !== written.current) {
      written.current = urlQ;
      setText(urlQ);
    }
  }, [urlQ]);
  useEffect(() => {
    if (debounced === text && debounced.trim() !== written.current) {
      written.current = debounced.trim();
      set('q', debounced.trim(), true);
    }
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = params.toString();
  const state = useAsync((signal) => fetchRestaurants(query, signal), [query]);
  const opts = (list, label) => [['', t('all')], ...list.map((v) => [v, label ? label(v) : v])];
  const num = (k) => (
    <Input
      label={t(k === 'guests' ? 'guests' : k)}
      type="number"
      min="0"
      defaultValue={get(k)}
      key={`${k}${get(k)}`}
      onBlur={(e) => e.target.value !== get(k) && set(k, e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  );
  const sel = (k, options, label = k) => (
    <Select
      label={t(label)}
      value={get(k)}
      onChange={(e) => set(k, e.target.value)}
      options={options}
    />
  );

  return (
    <>
      <h1>{t('restaurants')}</h1>
      <section className="card filters">
        <Input
          label={t('search')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          type="search"
        />
        {sel('city', opts(Object.keys(CITIES)))}
        {sel('district', opts(CITIES[get('city')] || []))}
        {sel(
          'cuisine',
          opts(CUISINES, (c) => t(`cuisine.${c}`)),
        )}
        {sel(
          'eventType',
          opts(EVENT_TYPES, (c) => t(`type.${c}`)),
        )}
        {num('guests')}
        {num('minPrice')}
        {num('maxPrice')}
        {num('maxTotal')}
        {sel(
          'rating',
          opts(['4', '4.5'], (v) => `★ ${v}+`),
        )}
        {sel('sort', [
          ['', t('byRating')],
          ['price_asc', t('price_asc')],
          ['price_desc', t('price_desc')],
          ['capacity', t('byCapacity')],
        ])}
        {sel(
          'size',
          [
            ['', '12'],
            ['24', '24'],
            ['48', '48'],
          ],
          'pageSize',
        )}
        <div className="row wide">
          {['parking', 'stage', 'sound', 'accessible', 'tamada'].map((k) => (
            <label key={k} className="check">
              <input
                type="checkbox"
                checked={get(k) === '1'}
                onChange={(e) => set(k, e.target.checked ? '1' : '')}
              />
              {t(k)}
            </label>
          ))}
          <button
            className="btn ghost"
            onClick={() => {
              setText('');
              written.current = '';
              setParams({});
            }}
          >
            {t('reset')}
          </button>
          {compare.length > 1 && (
            <Link className="btn gold" to="/compare">
              {t('compare')} ({compare.length})
            </Link>
          )}
        </div>
      </section>
      <Async state={state}>
        {(d) =>
          d.total === 0 ? (
            <Empty />
          ) : (
            <>
              <p className="muted">
                {t('found')}: {d.total}
              </p>
              <div className={`grid ${state.loading ? 'dim' : ''}`}>
                {d.items.map((r) => (
                  <RestaurantCard key={r.id} r={r} />
                ))}
              </div>
              <div className="row center">
                <button
                  className="btn ghost"
                  disabled={d.page <= 1}
                  onClick={() => set('page', String(d.page - 1))}
                >
                  {t('prev')}
                </button>
                <span>
                  {d.page} / {d.pages}
                </span>
                <button
                  className="btn ghost"
                  disabled={d.page >= d.pages}
                  onClick={() => set('page', String(d.page + 1))}
                >
                  {t('next')}
                </button>
              </div>
            </>
          )
        }
      </Async>
    </>
  );
}
