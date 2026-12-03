import { useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Async, Badge, Empty, Input, Select, formValues } from '../../components/ui.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { guestsToCsv, isPhone, parseGuestsCsv } from '../../domain/validation.js';
import { useCollection } from '../../hooks/useCollection.js';
import { projects } from '../../services/app.js';
import { downloadText } from '../../services/prefs.js';

export default function Guests() {
  const { allow, pid, user, project } = useOutletContext();
  const { t, te } = useI18n();
  const guests = useCollection('guests');
  const tables = useCollection('tables');
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [params, setParams] = useSearchParams();
  const rsvp = params.get('rsvp') || '';
  const edit = allow('guests.edit');
  const seat = allow('tables.edit');
  const shown = guests.items.filter((g) => !rsvp || g.rsvp === rsvp);
  const seatsTotal = tables.items.reduce((s, x) => s + x.capacity, 0);
  const missing = Math.max(guests.items.filter((g) => g.rsvp !== 'no').length - seatsTotal, 0);
  const opts = (prefix, list) => list.map((v) => [v, t(`${prefix}.${v}`)]);

  const submit = async (e) => {
    const v = formValues(e);
    const form = e.target;
    const bad = {
      name: !v.name.trim() && te('required'),
      phone: v.phone && !isPhone(v.phone) && te('phone'),
    };
    setErrors(bad);
    if (bad.name || bad.phone) return;
    if (
      await guests.save({
        ...editing,
        ...v,
        tableId: editing?.tableId || '',
        arrived: editing?.arrived || false,
      })
    ) {
      setEditing(null);
      form.reset();
    }
  };
  const importFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const rows = parseGuestsCsv(await file.text()).slice(0, 500);
    await guests.run(async () => {
      if (!rows.length) throw new Error('invalid');
      for (const g of rows)
        await projects.saveItem(pid, user, 'guests', {
          ...g,
          invite: 'draft',
          rsvp: 'wait',
          diet: '',
          tableId: '',
          arrived: false,
        });
    });
  };

  return (
    <>
      {edit && (
        <form key={editing?.id || 'new'} className="card filters" onSubmit={submit} noValidate>
          <Input label={t('name')} name="name" defaultValue={editing?.name} error={errors.name} />
          <Input
            label={t('phone')}
            name="phone"
            type="tel"
            defaultValue={editing?.phone}
            error={errors.phone}
          />
          <Select
            label={t('side')}
            name="side"
            defaultValue={editing?.side}
            options={opts('side', ['bride', 'groom', 'other'])}
          />
          <Select
            label={t('age')}
            name="age"
            defaultValue={editing?.age}
            options={opts('age', ['adult', 'child'])}
          />
          <Select
            label={t('inviteStatus')}
            name="invite"
            defaultValue={editing?.invite}
            options={opts('invite', ['draft', 'sent'])}
          />
          <Select
            label={t('rsvp')}
            name="rsvp"
            defaultValue={editing?.rsvp || 'wait'}
            options={opts('rsvp', ['wait', 'yes', 'no'])}
          />
          <Input label={t('diet')} name="diet" defaultValue={editing?.diet} />
          <div className="row">
            <button className="btn" disabled={guests.busy}>
              {editing ? t('save') : t('add')}
            </button>
            {editing && (
              <button type="button" className="btn ghost" onClick={() => setEditing(null)}>
                {t('cancel')}
              </button>
            )}
          </div>
        </form>
      )}
      <div className="row">
        <Select
          label={t('rsvp')}
          value={rsvp}
          onChange={(e) => setParams(e.target.value ? { rsvp: e.target.value } : {})}
          options={[['', t('all')], ...opts('rsvp', ['yes', 'wait', 'no'])]}
        />
        <button
          className="btn ghost"
          onClick={() => downloadText(`${project.title}.csv`, guestsToCsv(guests.items))}
        >
          {t('exportCsv')}
        </button>
        {edit && (
          <label className="btn ghost">
            {t('importCsv')}
            <input type="file" accept=".csv" hidden onChange={importFile} />
          </label>
        )}
      </div>
      <Async state={guests.state}>
        {() =>
          !shown.length ? (
            <Empty />
          ) : (
            <div className="grid">
              {shown.map((g) => (
                <article key={g.id} className="card">
                  <h3>{g.name}</h3>
                  <p className="muted">
                    {t(`side.${g.side}`)} · {t(`age.${g.age}`)} {g.phone}
                  </p>
                  <Badge tone={g.rsvp === 'yes' ? 'good' : ''}>{t(`rsvp.${g.rsvp}`)}</Badge>
                  {g.diet && <Badge>{g.diet}</Badge>}
                  <Select
                    label={t('table')}
                    disabled={!seat && !edit}
                    value={g.tableId || ''}
                    onChange={(e) => guests.save({ id: g.id, tableId: e.target.value })}
                    options={[['', '—'], ...tables.items.map((x) => [x.id, x.name])]}
                  />
                  {edit && (
                    <div className="row">
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={g.arrived}
                          onChange={(e) => guests.save({ id: g.id, arrived: e.target.checked })}
                        />
                        {t('arrived')}
                      </label>
                      <button
                        className="btn ghost"
                        onClick={() => {
                          setEditing(g);
                          scrollTo(0, 0);
                        }}
                      >
                        {t('edit')}
                      </button>
                      <button
                        className="btn danger"
                        onClick={() => window.confirm(t('confirmDelete')) && guests.remove(g)}
                      >
                        {t('delete')}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        }
      </Async>
      <h2>{t('tables')}</h2>
      {missing > 0 && (
        <div className="notice warn">
          {t('noSeats')}: {missing}
        </div>
      )}
      {seat && (
        <form
          className="card filters"
          onSubmit={async (e) => {
            const v = formValues(e);
            const form = e.target;
            if (await tables.save({ name: v.name, capacity: Number(v.capacity) })) form.reset();
          }}
        >
          <Input label={t('tableName')} name="name" required />
          <Input
            label={t('seats')}
            name="capacity"
            type="number"
            min="1"
            max="30"
            required
            defaultValue="10"
          />
          <button className="btn">{t('add')}</button>
        </form>
      )}
      <div className="grid">
        {tables.items.map((x) => {
          const sitting = guests.items.filter((g) => g.tableId === x.id);
          return (
            <div key={x.id} className="card">
              <h3>
                {t('table')} {x.name}
              </h3>
              <p>
                {sitting.length} / {x.capacity}
              </p>
              <p className="muted">{sitting.map((g) => g.name).join(', ')}</p>
              {seat && (
                <button className="btn danger" onClick={() => tables.remove(x)}>
                  {t('delete')}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
