import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import ProjectForm from '../../components/ProjectForm.jsx';
import { Async, Badge, Empty, Stat } from '../../components/ui.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { bookingStatus, progress } from '../../domain/booking.js';
import { formatTenge } from '../../domain/money.js';
import { formatDate } from '../../domain/validation.js';
import { useAction } from '../../hooks/useAction.js';
import { useAsync } from '../../hooks/useAsync.js';
import { bookings, projects } from '../../services/app.js';
export default function Overview() {
  const { project: p, pid, user, allow, owner, reload } = useOutletContext();
  const { t } = useI18n();
  const navigate = useNavigate();
  const state = useAsync(async () => {
    const [guests, tasks, orders, history, finance] = await Promise.all([
      projects.items(pid, user, 'guests'),
      projects.items(pid, user, 'tasks'),
      bookings.forProject(pid),
      projects.activity(pid, user),
      allow('budget.view') ? projects.finance(pid, user) : null,
    ]);
    return { guests, tasks, orders, history, finance };
  }, [pid, user.uid]);
  const [run, busy] = useAction(reload);
  const days = Math.max(Math.ceil((new Date(p.date) - Date.now()) / 86400000), 0);
  return (
    <Async state={state}>
      {(d) => (
        <>
          <p className="muted">
            {t(`type.${p.type}`)} · {p.city} · {formatDate(p.date)} {p.time}
          </p>
          {d.orders.some((b) => b.hallReady) && <div className="notice">✓ {t('hallReady')}</div>}
          <div className="grid stats">
            <Stat label={t('daysLeft')} value={days} />
            <Stat label={t('progress')} value={`${progress(d.tasks)}%`} />
            <Stat label={`${t('guests')} · ${t('planned')}`} value={p.guests} />
            <Stat
              label={`${t('guests')} · ${t('confirmed')}`}
              value={d.guests.filter((g) => g.rsvp === 'yes').length}
            />
            <Stat label={t('arrived')} value={d.guests.filter((g) => g.arrived).length} />
            {d.finance && <Stat label={t('budget')} value={formatTenge(d.finance.budget)} />}
          </div>
          <h2>{t('bookings')}</h2>
          {d.orders.length ? (
            <div className="grid">
              {d.orders.map((b) => (
                <Link key={b.id} className="card" to={`/bookings/${b.id}`}>
                  <h3>{b.restaurantName}</h3>
                  <p>
                    {b.hallName} · {formatDate(b.date)} · {t(`session.${b.session}`)}
                  </p>
                  <Badge>{t(`b.${bookingStatus(b)}`)}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <Empty>
              <Link
                className="btn"
                to={`/restaurants?city=${p.city}&guests=${p.guests}&eventType=${p.type}`}
              >
                {t('search')}
              </Link>
            </Empty>
          )}
          <h2>{t('history')}</h2>
          <ul className="card list">
            {d.history.map((h) => (
              <li key={h.id}>
                <b>{h.name}</b> · {new Date(h.at).toLocaleString('ru-RU')} · {h.action}:{' '}
                {h.before || '—'} → {h.after || '—'}
              </li>
            ))}
          </ul>
          {owner && (
            <details>
              <summary>{t('edit')}</summary>
              {d.finance && (
                <ProjectForm
                  initial={{ ...p, budget: d.finance.budget }}
                  busy={busy}
                  onSubmit={(v) => run(() => projects.update(pid, user, v))}
                />
              )}
              <button
                className="btn danger"
                onClick={async () => {
                  if (window.confirm(t('confirmDelete'))) {
                    try {
                      await projects.remove(pid, user);
                      navigate('/dashboard');
                    } catch (e) {
                      await run(() => {
                        throw e;
                      });
                    }
                  }
                }}
              >
                {t('delete')}
              </button>
            </details>
          )}
        </>
      )}
    </Async>
  );
}
