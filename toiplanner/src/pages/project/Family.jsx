import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Async, Badge, Input, Select, formValues } from '../../components/ui.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { PERMS, ROLE_DEFAULTS, inviteState } from '../../domain/permissions.js';
import { useAction } from '../../hooks/useAction.js';
import { useAsync } from '../../hooks/useAsync.js';
import { projects } from '../../services/app.js';
export default function Family() {
  const { project, pid, user, reload, owner } = useOutletContext();
  const { t } = useI18n();
  const invites = useAsync(() => (owner ? projects.invites(pid, user) : []), [pid]);
  const [role, setRole] = useState('assistant');
  const [perms, setPerms] = useState(ROLE_DEFAULTS.assistant);
  const [run, busy] = useAction(invites.reload);
  const [memberRun] = useAction(reload);
  const link = (id) => `${location.origin}/invite/${id}`;
  const boxes = (selected, onChange) => (
    <div className="row wide">
      {PERMS.map((p) => (
        <label key={p} className="check">
          <input
            type="checkbox"
            checked={selected.includes(p)}
            onChange={(e) =>
              onChange(e.target.checked ? [...selected, p] : selected.filter((x) => x !== p))
            }
          />
          {t(`perm.${p}`)}
        </label>
      ))}
    </div>
  );
  if (!owner) return null;
  return (
    <>
      <form
        className="card filters"
        onSubmit={async (e) => {
          const v = formValues(e);
          const form = e.target;
          if (await run(() => projects.invite(pid, user, { contact: v.contact, role, perms })))
            form.reset();
        }}
      >
        <Input label={t('contact')} name="contact" required />
        <Select
          label={t('role')}
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPerms(ROLE_DEFAULTS[e.target.value]);
          }}
          options={Object.keys(ROLE_DEFAULTS).map((r) => [r, t(`role.${r}`)])}
        />
        {boxes(perms, setPerms)}
        <p className="muted wide">{t('noSend')}</p>
        <button className="btn" disabled={busy}>
          {t('makeInvite')}
        </button>
      </form>
      <Async state={invites}>
        {(list) => (
          <div className="grid">
            {list.map((i) => {
              const s = inviteState(i);
              return (
                <div key={i.id} className="card">
                  <h3>{i.contact}</h3>
                  <Badge>{t(`invite.${s}`)}</Badge>
                  {s === 'sent' && (
                    <>
                      <input readOnly value={link(i.id)} aria-label="link" />
                      <div className="row">
                        <button
                          className="btn ghost"
                          onClick={() =>
                            run(() => navigator.clipboard.writeText(link(i.id)), 'copied')
                          }
                        >
                          {t('copy')}
                        </button>
                        <button
                          className="btn danger"
                          onClick={() => run(() => projects.revokeInvite(i.id, user))}
                        >
                          {t('revoke')}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Async>
      <h2>{t('members')}</h2>
      {Object.entries(project.members).map(([uid, m]) => (
        <div key={uid} className="card">
          <h3>
            {m.name} <Badge>{t(`role.${m.role}`)}</Badge>
          </h3>
          {boxes(m.perms, (next) =>
            memberRun(() => projects.setMember(pid, user, uid, { ...m, perms: next })),
          )}
          <button
            className="btn danger"
            onClick={() =>
              window.confirm(t('stopAccess')) &&
              memberRun(() => projects.setMember(pid, user, uid, null))
            }
          >
            {t('stopAccess')}
          </button>
        </div>
      ))}
    </>
  );
}
