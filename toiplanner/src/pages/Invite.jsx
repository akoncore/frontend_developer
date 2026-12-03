import { useNavigate, useParams } from 'react-router-dom';
import { Async, Badge } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { inviteState } from '../domain/permissions.js';
import { useAction } from '../hooks/useAction.js';
import { useAsync } from '../hooks/useAsync.js';
import { projects } from '../services/app.js';
export default function Invite() {
  const { token } = useParams();
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const state = useAsync(async () => {
    const i = await projects.getInvite(token);
    if (!i) throw new Error('invite_invalid');
    return i;
  }, [token]);
  const [run, busy] = useAction();
  return (
    <Async state={state}>
      {(i) => (
        <section className="card narrow">
          <h1>{t('joinTitle')}</h1>
          <h2>{i.projectTitle}</h2>
          <p>{t(`role.${i.role}`)}</p>
          <div className="row">
            {i.perms.map((p) => (
              <Badge key={p}>{t(`perm.${p}`)}</Badge>
            ))}
          </div>
          <Badge>{t(`invite.${inviteState(i)}`)}</Badge>
          {inviteState(i) === 'sent' && (
            <button
              className="btn gold"
              disabled={busy}
              onClick={async () => {
                const pid = await run(() => projects.accept(token, user));
                if (pid) navigate(`/projects/${pid}`);
              }}
            >
              {t('accept')}
            </button>
          )}
        </section>
      )}
    </Async>
  );
}
