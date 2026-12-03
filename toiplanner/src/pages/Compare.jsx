import { serviceName } from '../../shared/catalog.js';
import { Async, Empty } from '../components/ui.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { formatTenge } from '../domain/money.js';
import { useAsync } from '../hooks/useAsync.js';
import { fetchRestaurant } from '../services/restaurants.js';
export default function Compare() {
  const { t } = useI18n();
  const { compare } = useFavorites();
  const state = useAsync((s) => Promise.all(compare.map((id) => fetchRestaurant(id, s))), compare);
  if (!compare.length) return <Empty />;
  const rows = [
    ['perGuest', (r) => formatTenge(r.pricePerGuest)],
    ['menu', (r) => r.menus.map((m) => `${m.name}: ${formatTenge(m.price)}`).join('; ')],
    ['capacity', (r) => r.capacity],
    ['hallFee', (r) => formatTenge(r.halls[0].fee)],
    ['servicePct', (r) => `${r.servicePct}%`],
    ['included', (r) => r.included.map(serviceName).join(', ') || '—'],
    ['extraServices', (r) => r.services.map((s) => `${s.name} ${formatTenge(s.price)}`).join('; ')],
    ['deposit', (r) => `${r.depositPct}%`],
    ['cancelPolicy', (r) => r.cancelPolicy],
  ];
  return (
    <>
      <h1>{t('compare')}</h1>
      <Async state={state}>
        {(list) => (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th />
                  {list.map((r) => (
                    <th key={r.id}>{r.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([k, f]) => (
                  <tr key={k}>
                    <th>{t(k)}</th>
                    {list.map((r) => (
                      <td key={r.id}>{f(r)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>
    </>
  );
}
