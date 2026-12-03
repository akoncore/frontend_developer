import { useI18n } from '../../context/I18nContext.jsx';
import { formatTenge } from '../../domain/money.js';
import { Badge, Input, formValues } from '../ui.jsx';
// Қосымша тапсырыстар мен залал талаптары.
export default function Money({ d, act }) {
  const { t } = useI18n();
  const { staff, owner, allow, extras, claims, terms, reports } = d;
  if (!terms) return null;
  const submit = (method, keys) => async (e) => {
    const v = formValues(e);
    const form = e.target;
    if (await act(method, Object.fromEntries(keys.map((k) => [k, v[k]])))) form.reset();
  };
  return (
    <div className="grid two no-print">
      <section className="card">
        <h2>{t('extras')}</h2>
        {extras.map((x) => (
          <div key={x.id} className="item">
            <b>{x.title}</b> {x.qty} × {formatTenge(x.price)}{' '}
            <Badge tone={x.status === 'approved' ? 'good' : ''}>{t(`x.${x.status}`)}</Badge>
            <small className="muted">
              {x.requestedBy}
              {x.approvedByName
                ? ` → ${x.approvedByName}, ${new Date(x.approvedAt).toLocaleString('ru-RU')}`
                : ''}
            </small>
            {!staff && x.status === 'requested' && allow('extras.approve') && (
              <div className="row">
                <button className="btn" onClick={() => act('decideExtra', x.id, true)}>
                  {t('approve')}
                </button>
                <button className="btn danger" onClick={() => act('decideExtra', x.id, false)}>
                  {t('reject')}
                </button>
              </div>
            )}
          </div>
        ))}
        {staff && !reports.some((r) => r.status === 'closed') && (
          <form onSubmit={submit('addExtra', ['title', 'qty', 'price'])}>
            <Input label={t('title')} name="title" required />
            <Input label={t('qty')} name="qty" type="number" min="1" defaultValue="1" required />
            <Input label={`${t('price')}, ₸`} name="price" type="number" min="0" required />
            <button className="btn">{t('add')}</button>
          </form>
        )}
      </section>
      <section className="card">
        <h2>{t('claims')}</h2>
        {claims.map((c) => (
          <div key={c.id} className="item">
            <b>{c.item}</b> {formatTenge(c.amount)}{' '}
            <Badge tone={c.status === 'disputed' ? 'warn' : ''}>{t(`c.${c.status}`)}</Badge>
            <small className="muted">
              {c.description} · {c.by}
            </small>
            <div className="row">
              {owner && ['sent', 'fixed'].includes(c.status) && (
                <>
                  <button className="btn" onClick={() => act('setClaim', c.id, 'accepted')}>
                    {t('accept')}
                  </button>
                  <button className="btn ghost" onClick={() => act('setClaim', c.id, 'disputed')}>
                    {t('dispute')}
                  </button>
                </>
              )}
              {staff && c.status === 'disputed' && (
                <>
                  <button className="btn ghost" onClick={() => act('setClaim', c.id, 'fixed')}>
                    {t('resolveFix')}
                  </button>
                  <button className="btn danger" onClick={() => act('setClaim', c.id, 'removed')}>
                    {t('delete')}
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {staff && !reports.some((r) => r.status === 'closed') && (
          <form onSubmit={submit('addClaim', ['item', 'description', 'amount'])}>
            <Input label={t('item')} name="item" required />
            <Input label={t('description')} name="description" required />
            <Input label={`${t('amount')}, ₸`} name="amount" type="number" min="0" required />
            <button className="btn">{t('add')}</button>
          </form>
        )}
      </section>
    </div>
  );
}
