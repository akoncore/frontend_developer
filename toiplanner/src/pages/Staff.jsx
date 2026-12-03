import { Link } from 'react-router-dom';
import { Async, Badge, Empty, Stat } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { bookingStatus } from '../domain/booking.js';
import { formatDate } from '../domain/validation.js';
import { useAsync } from '../hooks/useAsync.js';
import { bookings } from '../services/app.js';
export default function Staff() {
  const { t } = useI18n();
  const { user } = useAuth();
  const state = useAsync(
    async () => ({
      ids: await bookings.staffRestaurants(user),
      list: (await bookings.forStaff(user)).sort((a, b) => a.date.localeCompare(b.date)),
    }),
    [user.uid],
  );
  return (
    <>
      <h1>{t('staff')}</h1>
      <Async state={state}>
        {({ ids, list }) => {
          if (!ids.length)
            return (
              <Empty>
                {t('noStaff')} (UID: {user.uid})
              </Empty>
            );
          const months = Object.entries(
            list.reduce(
              (m, b) => ({ ...m, [b.date.slice(0, 7)]: (m[b.date.slice(0, 7)] || 0) + 1 }),
              {},
            ),
          );
          return (
            <>
              <div className="grid stats">
                {['sent', 'changes', 'confirmed', 'completed'].map((s) => (
                  <Stat
                    key={s}
                    label={t(`b.${s}`)}
                    value={list.filter((b) => bookingStatus(b) === s).length}
                  />
                ))}
              </div>
              <p>
                {t('monthly')}:{' '}
                {months.map(([m, n]) => (
                  <Badge key={m}>
                    {m}: {n}
                  </Badge>
                ))}
              </p>
              {list.length ? (
                <div className="grid">
                  {list.map((b) => (
                    <Link key={b.id} className="card" to={`/bookings/${b.id}`}>
                      <h3>
                        {b.restaurantName} · {b.hallName}
                      </h3>
                      <p>
                        {b.clientName} · {formatDate(b.date)} · {t(`session.${b.session}`)} ·{' '}
                        {b.guests}
                      </p>
                      <Badge>{t(`b.${bookingStatus(b)}`)}</Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty />
              )}
            </>
          );
        }}
      </Async>
    </>
  );
}
