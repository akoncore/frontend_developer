import { CITIES, EVENT_TYPES } from '../../shared/catalog.js';
import { useI18n } from '../context/I18nContext.jsx';
import { Input, Select, formValues } from './ui.jsx';
export default function ProjectForm({ initial = {}, onSubmit, busy }) {
  const { t } = useI18n();
  return (
    <form
      className="card filters"
      onSubmit={(e) => {
        const v = formValues(e);
        const form = e.target;
        onSubmit(v, form);
      }}
    >
      <Input label={t('title')} name="title" required maxLength="80" defaultValue={initial.title} />
      <Select
        label={t('eventType')}
        name="type"
        defaultValue={initial.type}
        options={EVENT_TYPES.map((x) => [x, t(`type.${x}`)])}
      />
      <Select
        label={t('city')}
        name="city"
        defaultValue={initial.city}
        options={Object.keys(CITIES).map((c) => [c, c])}
      />
      <Input label={t('date')} name="date" type="date" required defaultValue={initial.date} />
      <Input
        label={t('time')}
        name="time"
        type="time"
        required
        defaultValue={initial.time || '18:00'}
      />
      <Input
        label={t('guests')}
        name="guests"
        type="number"
        min="1"
        required
        defaultValue={initial.guests}
      />
      <Input
        label={`${t('budget')}, ₸`}
        name="budget"
        type="number"
        min="0"
        required
        defaultValue={initial.budget}
      />
      <Input label={t('wishes')} name="wishes" defaultValue={initial.wishes} />
      <button className="btn" disabled={busy}>
        {t('save')}
      </button>
    </form>
  );
}
