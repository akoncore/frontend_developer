import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { serviceName } from '../../shared/catalog.js';
import { Cover } from '../components/RestaurantCard.jsx';
import { Async, Badge, Input, Select } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { SESSIONS, isSlotFree } from '../domain/booking.js';
import { estimate, formatTenge } from '../domain/money.js';
import { useAction } from '../hooks/useAction.js';
import { useAsync } from '../hooks/useAsync.js';
import { bookings, projects } from '../services/app.js';
import { fetchRestaurant } from '../services/restaurants.js';

function BookingForm({ r }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const mine = useAsync(
    async () => (await projects.list(user)).filter((p) => p.ownerId === user.uid),
    [user.uid],
  );
  const [f, setF] = useState({
    projectId: '',
    hallId: r.halls[0].id,
    date: '',
    session: 'evening',
    guests: 50,
    menuId: 'm1',
    serviceIds: [],
    agree: false,
  });
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const hall = r.halls.find((h) => h.id === f.hallId);
  const menu = r.menus.find((m) => m.id === f.menuId);
  const sum = estimate({
    guests: f.guests,
    pricePerGuest: menu.price,
    hallFee: hall.fee,
    services: r.services.filter((s) => f.serviceIds.includes(s.id)),
    servicePct: r.servicePct,
  });
  const slots = useAsync(
    async () =>
      f.date
        ? Promise.all(
            SESSIONS.map(async (s) => {
              const x = await bookings.slot(r.id, f.hallId, f.date, s);
              return [s, isSlotFree(x) ? 'free' : x.status];
            }),
          )
        : [],
    [r.id, f.hallId, f.date],
  );
  const [run, busy] = useAction(slots.reload);
  const submit = async (e, list) => {
    e.preventDefault();
    const id = await run(() =>
      bookings.request(user, { ...f, projectId: f.projectId || list[0].id, restaurant: r }),
    );
    if (id) navigate(`/bookings/${id}`);
  };
  return (
    <Async state={mine}>
      {(list) =>
        !list.length ? (
          <p>
            {t('needProject')}{' '}
            <Link className="btn" to="/dashboard">
              {t('newProject')}
            </Link>
          </p>
        ) : (
          <form onSubmit={(e) => submit(e, list)} className="filters">
            <Select
              label={t('project')}
              value={f.projectId}
              onChange={up('projectId')}
              options={list.map((p) => [p.id, p.title])}
            />
            <Select
              label={t('hall')}
              value={f.hallId}
              onChange={up('hallId')}
              options={r.halls.map((h) => [h.id, `${h.name} (${h.capacity})`])}
            />
            <Input
              label={t('date')}
              type="date"
              required
              min={new Date().toISOString().slice(0, 10)}
              value={f.date}
              onChange={up('date')}
            />
            <Select
              label={t('session')}
              value={f.session}
              onChange={up('session')}
              options={SESSIONS.map((s) => [s, t(`session.${s}`)])}
            />
            <Input
              label={t('guests')}
              type="number"
              required
              min="1"
              max={hall.capacity}
              value={f.guests}
              onChange={up('guests')}
            />
            <Select
              label={t('menu')}
              value={f.menuId}
              onChange={up('menuId')}
              options={r.menus.map((m) => [m.id, `${m.name} — ${formatTenge(m.price)}`])}
            />
            <div className="row wide">
              {r.services.map((s) => (
                <label key={s.id} className="check">
                  <input
                    type="checkbox"
                    checked={f.serviceIds.includes(s.id)}
                    onChange={(e) =>
                      setF({
                        ...f,
                        serviceIds: e.target.checked
                          ? [...f.serviceIds, s.id]
                          : f.serviceIds.filter((x) => x !== s.id),
                      })
                    }
                  />
                  {s.name} +{formatTenge(s.price)}
                </label>
              ))}
            </div>
            {slots.data?.length > 0 && (
              <div className="row wide">
                {slots.data.map(([s, st]) => (
                  <Badge key={s} tone={st === 'free' ? 'good' : 'warn'}>
                    {t(`session.${s}`)}: {t(`slot.${st}`)}
                  </Badge>
                ))}
              </div>
            )}
            <p className="wide total">
              {t('estimate')}: <b>{formatTenge(sum.total)}</b> · {t('deposit')}:{' '}
              {formatTenge((sum.total * r.depositPct) / 100)}
            </p>
            <label className="check wide">
              <input
                type="checkbox"
                required
                checked={f.agree}
                onChange={(e) => setF({ ...f, agree: e.target.checked })}
              />
              {t('agree')}: {r.cancelPolicy}
            </label>
            <button className="btn gold" disabled={busy}>
              {t('send')}
            </button>
          </form>
        )
      }
    </Async>
  );
}

export default function RestaurantDetails() {
  const { id } = useParams();
  const { t } = useI18n();
  const { user } = useAuth();
  const state = useAsync((s) => fetchRestaurant(id, s), [id]);
  return (
    <Async state={state}>
      {(r) => (
        <>
          <section className="card">
            <Cover r={r} />
            <h1>{r.name}</h1>
            <p>{r.description}</p>
            <dl>
              {[
                ['address', r.address],
                ['district', r.district],
                ['perGuest', formatTenge(r.pricePerGuest)],
                ['capacity', r.capacity],
                ['rating', `★ ${r.rating} (${r.reviews} ${t('reviews')})`],
                ['cuisine', t(`cuisine.${r.cuisine}`)],
                ['servicePct', `${r.servicePct}%`],
                ['deposit', `${r.depositPct}%`],
                ['cancelPolicy', r.cancelPolicy],
                ['included', r.included.map(serviceName).join(', ') || '—'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{t(k)}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="row">
              {['parking', 'stage', 'sound', 'accessible']
                .filter((k) => r[k])
                .map((k) => (
                  <Badge key={k}>{t(k)}</Badge>
                ))}
              <a
                className="btn ghost"
                target="_blank"
                rel="noreferrer"
                href={`https://2gis.kz/search/${encodeURIComponent(r.address)}`}
              >
                {t('map')}
              </a>
            </div>
          </section>
          <h2>{t('halls')}</h2>
          <div className="grid">
            {r.halls.map((h) => (
              <div className="card" key={h.id}>
                <h3>{h.name}</h3>
                <p>
                  {t('capacity')}: {h.capacity}
                </p>
                <p>
                  {t('perTable')}: {h.seatsPerTable}
                </p>
                <p>
                  {t('hallFee')}: {formatTenge(h.fee)}
                </p>
              </div>
            ))}
          </div>
          <section className="card">
            <h2>{t('book')}</h2>
            {user ? (
              <BookingForm key={r.id} r={r} />
            ) : (
              <p>
                <Link className="btn" to="/login" state={{ from: `/restaurants/${r.id}` }}>
                  {t('needLogin')}
                </Link>
              </p>
            )}
          </section>
        </>
      )}
    </Async>
  );
}
