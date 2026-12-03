import { useParams } from 'react-router-dom';
import Money from '../components/booking/Money.jsx';
import Report from '../components/booking/Report.jsx';
import { Async, Badge } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { bookingStatus, canMove } from '../domain/booking.js';
import { formatTenge } from '../domain/money.js';
import { formatDate } from '../domain/validation.js';
import { useBooking } from '../hooks/useBooking.js';
import { formValues, Input } from '../components/ui.jsx';

export default function Booking() {
  const { bid } = useParams();
  const { t } = useI18n();
  const { user } = useAuth();
  const { state, act, busy } = useBooking(bid, user);
  return (
    <Async state={state}>
      {(d) => {
        const { booking: b, staff, owner, terms } = d;
        const s = bookingStatus(b);
        const button = (to, label, tone = '') => (
          <button className={`btn ${tone}`} disabled={busy} onClick={() => act('move', to)}>
            {t(label)}
          </button>
        );
        return (
          <>
            <section className="card no-print">
              <h1>
                {b.restaurantName} · {b.hallName}
              </h1>
              <p>
                {b.projectTitle} · {formatDate(b.date)} · {t(`session.${b.session}`)} ·{' '}
                {t('guests')}: {b.guests}
              </p>
              <Badge>{t(`b.${s}`)}</Badge>
              {b.hallReady && <Badge tone="good">{t('hallReady')}</Badge>}
              {['sent', 'review', 'changes'].includes(s) && (
                <p className="muted">
                  {t('holdUntil')}: {new Date(b.holdUntil).toLocaleString('ru-RU')}
                </p>
              )}
              {terms && (
                <>
                  <h3>{t('terms')}</h3>
                  <p>
                    {terms.menuName}: {formatTenge(terms.pricePerGuest)} · {t('hallFee')}:{' '}
                    {formatTenge(terms.hallFee)} · {terms.services.map((x) => x.name).join(', ')} ·{' '}
                    <b>{formatTenge(terms.total)}</b>
                  </p>
                  <p className="muted">
                    {t('calcRule')} {terms.cancelPolicy}
                  </p>
                  {s === 'changes' && terms.proposal && (
                    <div className="notice">
                      {t('proposal')}: {formatTenge(terms.proposal.pricePerGuest)} {t('perGuest')} —{' '}
                      {terms.proposal.note}
                    </div>
                  )}
                </>
              )}
              <div className="row">
                {staff && s === 'sent' && button('review', 'take', 'ghost')}
                {staff && ['sent', 'review'].includes(s) && (
                  <>
                    {button('confirmed', 'accept')}
                    {button('rejected', 'reject', 'danger')}
                  </>
                )}
                {owner && s === 'changes' && button('confirmed', 'accept')}
                {(owner || staff) &&
                  canMove(s, 'cancelled') &&
                  button('cancelled', 'cancelBooking', 'danger')}
                {staff && s === 'confirmed' && (
                  <>
                    {!b.hallReady && (
                      <button className="btn gold" onClick={() => act('setStage', true)}>
                        {t('markReady')}
                      </button>
                    )}
                    {button('completed', 'complete', 'ghost')}
                  </>
                )}
              </div>
              {staff && ['sent', 'review'].includes(s) && (
                <form
                  className="filters"
                  onSubmit={(e) => {
                    const v = formValues(e);
                    act('propose', v.price, v.note);
                  }}
                >
                  <Input label={t('proposal')} name="price" type="number" min="1" required />
                  <Input label={t('note')} name="note" required />
                  <button className="btn ghost">{t('propose')}</button>
                </form>
              )}
            </section>
            {['confirmed', 'completed'].includes(s) && (
              <>
                <Money d={d} act={act} />
                <Report d={d} act={act} busy={busy} />
              </>
            )}
          </>
        );
      }}
    </Async>
  );
}
