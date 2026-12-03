import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Async, Badge, Empty, Input, Select, formValues } from '../../components/ui.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { TASK_STATUSES, progress } from '../../domain/booking.js';
import { formatDate } from '../../domain/validation.js';
import { useCollection } from '../../hooks/useCollection.js';
export default function Tasks() {
  const { allow, user, project } = useOutletContext();
  const { t } = useI18n();
  const list = useCollection('tasks');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const manage = allow('tasks.manage');
  const people = [
    [project.ownerId, project.ownerName],
    ...Object.entries(project.members).map(([id, m]) => [id, m.name]),
  ];
  const shown = list.items
    .filter((x) => !status || x.status === status)
    .sort((a, b) => a.order - b.order);
  return (
    <>
      <p className="total">
        {t('progress')}: <b>{progress(list.items)}%</b>
      </p>
      <progress max="100" value={progress(list.items)} />
      {manage && (
        <form
          className="card filters"
          onSubmit={async (e) => {
            const v = formValues(e);
            const form = e.target;
            if (
              await list.save({
                ...v,
                required: v.required === 'on',
                status: 'todo',
                order: Date.now(),
              })
            )
              form.reset();
          }}
        >
          <Input label={t('title')} name="title" required />
          <Select label={t('assignee')} name="assignee" options={people} />
          <Input label={t('due')} name="due" type="date" required />
          <label className="check">
            <input type="checkbox" name="required" />
            {t('required')}
          </label>
          <button className="btn">{t('add')}</button>
        </form>
      )}
      <Select
        label={t('status')}
        value={status}
        onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}
        options={[['', t('all')], ...TASK_STATUSES.map((s) => [s, t(`task.${s}`)])]}
      />
      <Async state={list.state}>
        {() =>
          !shown.length ? (
            <Empty />
          ) : (
            <div className="grid">
              {shown.map((x) => (
                <article key={x.id} className="card">
                  <h3>{x.stage ? t(`stage.${x.stage}`) : x.title}</h3>
                  <p className="muted">
                    {people.find((p) => p[0] === x.assignee)?.[1] || '—'} · {formatDate(x.due)}
                  </p>
                  {x.required && <Badge>{t('required')}</Badge>}
                  <Select
                    label={t('status')}
                    value={x.status}
                    disabled={!manage && x.assignee !== user.uid}
                    onChange={(e) => list.save({ id: x.id, status: e.target.value })}
                    options={TASK_STATUSES.map((s) => [s, t(`task.${s}`)])}
                  />
                  {manage && (
                    <>
                      <Select
                        label={t('assignee')}
                        value={x.assignee}
                        onChange={(e) => list.save({ id: x.id, assignee: e.target.value })}
                        options={people}
                      />
                      {!x.stage && (
                        <button className="btn danger" onClick={() => list.remove(x)}>
                          {t('delete')}
                        </button>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          )
        }
      </Async>
    </>
  );
}
