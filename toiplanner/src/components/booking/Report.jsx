import { useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { balance, formatTenge, lineSum, reportTotals } from '../../domain/money.js';
import { formatDate } from '../../domain/validation.js';
import { Badge, Input, Select, Stat, formValues } from '../ui.jsx';

function Payments({ d, act, busy, due, overpaid }) {
  const { t } = useI18n();
  const key = useRef(crypto.randomUUID());
  const { staff, allow, payments } = d;
  const mayPay = staff ? overpaid > 0 : allow('payment.make');
  const submit = async (e) => {
    const v = formValues(e);
    const form = e.target;
    if (
      await act('pay', {
        requestKey: key.current,
        amount: v.amount,
        method: v.method,
        type: staff ? 'refund' : v.type,
      })
    ) {
      key.current = crypto.randomUUID();
      form.reset();
    }
  };
  if (!staff && !allow('payments.view') && !allow('report.view')) return null;
  return (
    <section className="card">
      <h2>{t('payments')}</h2>
      <div className="notice warn no-print">{t('payDemo')}</div>
      {payments.map((p) => (
        <div key={p.id} className="item">
          {new Date(p.at).toLocaleDateString('ru-RU')} · {t(`pt.${p.type}`)} ·{' '}
          <b>{formatTenge(p.amount)}</b> · {p.method} · {p.payer}{' '}
          <Badge tone={p.status === 'confirmed' ? 'good' : 'warn'}>{t(`p.${p.status}`)}</Badge>
          {staff && p.status === 'pending' && (
            <div className="row no-print">
              <button className="btn" onClick={() => act('verifyPayment', p.id, true)}>
                {t('approve')}
              </button>
              <button className="btn danger" onClick={() => act('verifyPayment', p.id, false)}>
                {t('reject')}
              </button>
            </div>
          )}
        </div>
      ))}
      {mayPay && (
        <form className="filters no-print" onSubmit={submit}>
          <Input
            label={`${t('amount')}, ₸`}
            name="amount"
            type="number"
            min="1"
            required
            key={due + overpaid}
            defaultValue={(staff ? overpaid : due) || ''}
          />
          {!staff && (
            <Select
              label={t('status')}
              name="type"
              options={['final', 'deposit', 'partial'].map((x) => [x, t(`pt.${x}`)])}
            />
          )}
          <Select
            label={t('method')}
            name="method"
            options={['Kaspi (demo)', 'Карта (demo)', 'Cash'].map((x) => [x, x])}
          />
          <button className="btn gold" disabled={busy}>
            {t(staff ? 'refund' : 'pay')}
          </button>
        </form>
      )}
    </section>
  );
}

export default function Report({ d, act, busy }) {
  const { t } = useI18n();
  const { booking: b, staff, allow, reports, payments, comments } = d;
  const [chosen, setChosen] = useState(null);
  const r = reports.find((x) => x.version === chosen) || reports[0];
  const totals = r && reportTotals(r.lines, payments);
  const money = totals || balance(d.terms?.total || 0, payments);
  const latest = r && r.version === reports[0].version;
  const closed = reports[0]?.status === 'closed';
  return (
    <>
      {staff && !['approved', 'closed'].includes(reports[0]?.status) && (
        <form
          className="card filters no-print"
          onSubmit={(e) => {
            const v = formValues(e);
            setChosen(null);
            act('createReport', v);
          }}
        >
          <Input
            label={t('actualGuests')}
            name="actualGuests"
            type="number"
            min="0"
            required
            defaultValue={reports[0]?.actualGuests ?? b.guests}
          />
          <Input
            label={t('usedTables')}
            name="tables"
            type="number"
            min="0"
            required
            defaultValue={reports[0]?.tables ?? Math.ceil(b.guests / 10)}
          />
          <Input
            label={`${t('deduction')}, ₸`}
            name="deduction"
            type="number"
            min="0"
            defaultValue={reports[0]?.lines.find((l) => l.kind === 'deduction')?.price || 0}
          />
          <Input
            label={t('reason')}
            name="deductionTitle"
            defaultValue={reports[0]?.lines.find((l) => l.kind === 'deduction')?.title}
          />
          <button className="btn" disabled={busy}>
            {t('createReport')}
          </button>
        </form>
      )}
      {r && (
        <section className="card print-area">
          <div className="row between">
            <h2>
              {t('report')} {r.number} · {t('version')} {r.version}
            </h2>
            <button className="btn ghost no-print" onClick={() => window.print()}>
              {t('print')}
            </button>
          </div>
          <div className="row no-print">
            {reports.length > 1 &&
              reports.map((x) => (
                <button
                  key={x.version}
                  className={`btn ghost ${x.version === r.version ? 'on' : ''}`}
                  onClick={() => setChosen(x.version)}
                >
                  v{x.version}
                </button>
              ))}
          </div>
          <p>
            {b.projectTitle} · №{b.id.slice(0, 8)} · {b.restaurantName}, {b.hallName} ·{' '}
            {b.clientName} · {formatDate(b.date)} · {new Date(r.createdAt).toLocaleString('ru-RU')}{' '}
            · {r.manager}
          </p>
          <p>
            {t('guests')}: {t('agreed')} {b.guests} · {t('actualGuests')} {r.actualGuests} ·{' '}
            {t('usedTables')} {r.tables}
          </p>
          <Badge>{t(`r.${r.status}`)}</Badge>
          <Badge>{t(`ps.${money.state}`)}</Badge>
          {r.approvedBy && (
            <p>
              {t('approvedBy')}: {r.approvedBy}, {new Date(r.approvedAt).toLocaleString('ru-RU')}
            </p>
          )}
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {['line', 'qty', 'unit', 'price', 'sum'].map((k) => (
                    <th key={k}>{t(k)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.lines.map((l) => (
                  <tr key={l.id}>
                    <td>
                      {l.title}
                      {l.claimStatus && <Badge>{t(`c.${l.claimStatus}`)}</Badge>}
                      {l.note && <small className="muted"> {l.note}</small>}
                      {r.corrections
                        .filter((c) => c.lineId === l.id)
                        .map((c) => (
                          <small key={c.at} className="error">
                            {' '}
                            {c.by}: {c.text}
                          </small>
                        ))}
                    </td>
                    <td>{l.qty}</td>
                    <td>{l.unit}</td>
                    <td>{formatTenge(l.price)}</td>
                    <td>
                      {['deduction', 'discount'].includes(l.kind) ? '− ' : ''}
                      {formatTenge(lineSum(l))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid stats">
            <Stat label={t('total')} value={formatTenge(totals.total)} />
            <Stat label={t('paid')} value={formatTenge(totals.paid)} />
            <Stat label={t('disputed')} value={formatTenge(totals.disputed)} />
            {totals.overpaid ? (
              <Stat label={t('overpaid')} value={formatTenge(totals.overpaid)} />
            ) : (
              <Stat label={t('left')} value={formatTenge(totals.due)} />
            )}
          </div>
          <p className="muted">{t('notFiscal')}</p>
          <div className="row no-print">
            {staff && r.status === 'draft' && latest && (
              <button className="btn gold" onClick={() => act('sendReport', r.version)}>
                {t('sendClient')}
              </button>
            )}
            {staff && r.status === 'approved' && (
              <button className="btn" onClick={() => act('closeReport', r.version)}>
                {t('closeReport')}
              </button>
            )}
            {!staff && r.status === 'sent' && latest && allow('report.approve') && (
              <button className="btn gold" onClick={() => act('approveReport', r.version)}>
                {t('approve')}
              </button>
            )}
          </div>
          {!staff &&
            ['sent', 'correction'].includes(r.status) &&
            latest &&
            allow('report.approve') && (
              <form
                className="filters no-print"
                onSubmit={async (e) => {
                  const v = formValues(e);
                  const form = e.target;
                  if (await act('requestCorrection', r, v.line, v.text)) form.reset();
                }}
              >
                <Select
                  label={t('line')}
                  name="line"
                  options={r.lines.map((l) => [l.id, l.title])}
                />
                <Input label={t('note')} name="text" required />
                <button className="btn ghost">{t('askFix')}</button>
              </form>
            )}
          <div className="no-print">
            <h3>{t('comments')}</h3>
            {comments.map((c) => (
              <div key={c.id} className="item">
                <b>{c.by}</b>: {c.text}
              </div>
            ))}
            {!staff && !closed && allow('report.comment') && (
              <form
                className="filters"
                onSubmit={async (e) => {
                  const v = formValues(e);
                  const form = e.target;
                  if (await act('comment', v.text)) form.reset();
                }}
              >
                <Input label={t('note')} name="text" required />
                <button className="btn ghost">{t('add')}</button>
              </form>
            )}
          </div>
        </section>
      )}
      <Payments d={d} act={act} busy={busy} due={money.due} overpaid={money.overpaid} />
    </>
  );
}
