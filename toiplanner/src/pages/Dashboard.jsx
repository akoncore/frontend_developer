import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProjectForm from '../components/ProjectForm.jsx';
import { Async, Badge, Empty, Select, Stat } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { TASK_STATUSES, bookingStatus, progress } from '../domain/booking.js';
import { formatTenge } from '../domain/money.js';
import { formatDate } from '../domain/validation.js';
import { useAction } from '../hooks/useAction.js';
import { useDashboard } from '../hooks/useDashboard.js';
import { useAsync } from '../hooks/useAsync.js';
import { projects } from '../services/app.js';

function Breakdown({ title, rows, total }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      {rows.map(([label, n, to]) => (
        <Link key={label} to={to || '#'} className="meter">
          <span>
            {label}: {n}
          </span>
          <i style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
        </Link>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const state = useAsync(() => projects.list(user), [user.uid]);
  const details = useDashboard(state.data || []);
  const [params, setParams] = useSearchParams();
  const filter = params.get('project') || '';
  const [creating, setCreating] = useState(false);
  const [run, busy] = useAction(state.reload);
  const list = useMemo(
    () => (state.data || []).filter((p) => !filter || p.id === filter),
    [state.data, filter],
  );
  const detailedList = useMemo(
    () => (details.data || []).filter((p) => !filter || p.id === filter),
    [details.data, filter],
  );
  const all = useMemo(
    () => ({
      guests: detailedList.flatMap((p) => p.guestList),
      tasks: detailedList.flatMap((p) => p.tasks),
      orders: detailedList.flatMap((p) => p.bookings),
      spent: detailedList.flatMap((p) => p.expenses),
    }),
    [detailedList],
  );
  const first = list[0];
  const create = async (v) => {
    if (await run(() => projects.create(user, v))) setCreating(false);
  };
  return (
    <>
      <div className="row between">
        <h1>{t('dashboard')}</h1>
        <button className="btn gold" onClick={() => setCreating(!creating)}>
          {creating ? t('cancel') : t('newProject')}
        </button>
      </div>
      {creating && <ProjectForm onSubmit={create} busy={busy} />}
      <Async state={state}>
        {(data) =>
          !data.length ? (
            <Empty />
          ) : (
            <>
              <Select
                label={t('project')}
                value={filter}
                onChange={(e) => setParams(e.target.value ? { project: e.target.value } : {})}
                options={[['', t('all')], ...data.map((p) => [p.id, p.title])]}
              />
              <h2>{t('projects')}</h2>
              <div className="grid">
                {list.map((p) => (
                  <Link key={p.id} to={`/projects/${p.id}`} className="card">
                    <h3>{p.title}</h3>
                    <p>
                      {formatDate(p.date)} · {p.city}
                    </p>
                    {(detailedList.find((item) => item.id === p.id)?.bookings || []).map((b) => (
                      <Badge key={b.id}>
                        {b.restaurantName}: {t(`b.${bookingStatus(b)}`)}
                      </Badge>
                    ))}
                  </Link>
                ))}
              </div>
              <Async state={details}>
                {() => (
                  <>
                    <div className="grid stats">
                      <Stat label={t('projects')} value={list.length} />
                      <Stat
                        label={`${t('guestList')} · ${t('confirmed')}`}
                        value={all.guests.filter((g) => g.rsvp === 'yes').length}
                      />
                      <Stat label={t('progress')} value={`${progress(all.tasks)}%`} />
                      <Stat
                        label={`${t('bookings')} · ${t('confirmed')}`}
                        value={all.orders.filter((b) => b.status === 'confirmed').length}
                      />
                      <Stat
                        label={`${t('budget')} · ${t('agreed')}`}
                        value={formatTenge(all.spent.reduce((s, x) => s + x.agreed, 0))}
                      />
                    </div>
                    <div className="grid">
                      <Breakdown
                        title={t('byRsvp')}
                        total={all.guests.length}
                        rows={['yes', 'wait', 'no'].map((k) => [
                          t(`rsvp.${k}`),
                          all.guests.filter((g) => g.rsvp === k).length,
                          first && `/projects/${first.id}/guests?rsvp=${k}`,
                        ])}
                      />
                      <Breakdown
                        title={t('byTask')}
                        total={all.tasks.length}
                        rows={TASK_STATUSES.map((k) => [
                          t(`task.${k}`),
                          all.tasks.filter((x) => x.status === k).length,
                          first && `/projects/${first.id}/tasks?status=${k}`,
                        ])}
                      />
                    </div>
                  </>
                )}
              </Async>
            </>
          )
        }
      </Async>
    </>
  );
}
