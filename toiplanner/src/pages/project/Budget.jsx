import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Async, Empty, ErrorBox, Input, Select, Stat, formValues } from '../../components/ui.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { formatTenge, toTenge } from '../../domain/money.js';
import { formatDate } from '../../domain/validation.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useCollection } from '../../hooks/useCollection.js';
import { projects } from '../../services/app.js';
const CATS = [
  'restaurant',
  'hall',
  'tamada',
  'photo',
  'music',
  'decor',
  'clothes',
  'transport',
  'invites',
  'other',
];
function BudgetBody() {
  const { allow, owner, pid, user } = useOutletContext();
  const { t } = useI18n();
  const list = useCollection('expenses');
  const finance = useAsync(() => projects.finance(pid, user), [pid]);
  const [editing, setEditing] = useState(null);
  const total = (k) => list.items.reduce((s, x) => s + x[k], 0);
  const forecast = list.items.reduce((s, x) => s + (x.agreed || x.planned), 0);
  const over = finance.data ? forecast - finance.data.budget : 0;
  const submit = async (e) => {
    const v = formValues(e);
    const form = e.target;
    const item = {
      ...editing,
      ...v,
      planned: toTenge(v.planned),
      agreed: toTenge(v.agreed),
      paid: toTenge(v.paid),
    };
    if (await list.save(item)) {
      setEditing(null);
      form.reset();
    }
  };
  return (
    <>
      <div className="grid stats">
        {finance.data && <Stat label={t('budget')} value={formatTenge(finance.data.budget)} />}
        <Stat label={t('planned')} value={formatTenge(total('planned'))} />
        <Stat label={t('agreed')} value={formatTenge(total('agreed'))} />
        <Stat label={t('paid')} value={formatTenge(total('paid'))} />
        <Stat label={t('left')} value={formatTenge(Math.max(total('agreed') - total('paid'), 0))} />
      </div>
      {over > 0 && (
        <div className="notice warn">
          {t('overBudget')}: {formatTenge(over)}
        </div>
      )}
      {allow('budget.add') && (
        <form key={editing?.id || 'new'} className="card filters" onSubmit={submit}>
          <Input label={t('title')} name="title" required defaultValue={editing?.title} />
          <Select
            label={t('category')}
            name="category"
            defaultValue={editing?.category}
            options={CATS.map((c) => [c, t(`cat.${c}`)])}
          />
          <Input
            label={`${t('planned')}, ₸`}
            name="planned"
            type="number"
            min="0"
            required
            defaultValue={editing?.planned}
          />
          <Input
            label={`${t('agreed')}, ₸`}
            name="agreed"
            type="number"
            min="0"
            readOnly={!owner}
            defaultValue={editing?.agreed || 0}
          />
          <Input
            label={`${t('paid')}, ₸`}
            name="paid"
            type="number"
            min="0"
            readOnly={!owner}
            defaultValue={editing?.paid || 0}
          />
          <Input label={t('payer')} name="payer" defaultValue={editing?.payer} />
          <Input label={t('due')} name="due" type="date" defaultValue={editing?.due} />
          <Input label={t('note')} name="note" defaultValue={editing?.note} />
          <button className="btn" disabled={list.busy}>
            {editing ? t('save') : t('add')}
          </button>
        </form>
      )}
      <Async state={list.state}>
        {(rows) =>
          !rows.length ? (
            <Empty />
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {['title', 'category', 'planned', 'agreed', 'paid', 'left', 'payer', 'due'].map(
                      (k) => (
                        <th key={k}>{t(k)}</th>
                      ),
                    )}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((x) => (
                    <tr key={x.id}>
                      <td>{x.title}</td>
                      <td>{t(`cat.${x.category}`)}</td>
                      <td>{formatTenge(x.planned)}</td>
                      <td>{formatTenge(x.agreed)}</td>
                      <td>{formatTenge(x.paid)}</td>
                      <td>{formatTenge(Math.max(x.agreed - x.paid, 0))}</td>
                      <td>{x.payer}</td>
                      <td>{formatDate(x.due)}</td>
                      <td>
                        {owner && (
                          <div className="row">
                            <button className="btn ghost" onClick={() => setEditing(x)}>
                              {t('edit')}
                            </button>
                            <button
                              className="btn danger"
                              onClick={() => window.confirm(t('confirmDelete')) && list.remove(x)}
                            >
                              {t('delete')}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Async>
    </>
  );
}
export default function Budget() {
  const { allow } = useOutletContext();
  return allow('budget.view') ? <BudgetBody /> : <ErrorBox error={new Error('denied')} />;
}
