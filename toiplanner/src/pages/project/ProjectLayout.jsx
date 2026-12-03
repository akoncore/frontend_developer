import { Suspense } from 'react';
import { NavLink, Outlet, useParams } from 'react-router-dom';
import { Async, Loader } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { can } from '../../domain/permissions.js';
import { useAsync } from '../../hooks/useAsync.js';
import { projects } from '../../services/app.js';
export default function ProjectLayout() {
  const { pid } = useParams();
  const { t } = useI18n();
  const { user } = useAuth();
  const state = useAsync(() => projects.load(pid, user), [pid, user.uid]);
  return (
    <Async state={state}>
      {(project) => {
        const allow = (p) => can(project, user.uid, p);
        const owner = project.ownerId === user.uid;
        const tabs = [
          ['', 'overview', true],
          ['guests', 'guestList', true],
          ['budget', 'budget', allow('budget.view')],
          ['tasks', 'tasks', true],
          ['family', 'family', owner],
        ];
        return (
          <>
            <h1>{project.title}</h1>
            <nav className="tabs">
              {tabs
                .filter((x) => x[2])
                .map(([to, k]) => (
                  <NavLink key={k} end to={to}>
                    {t(k)}
                  </NavLink>
                ))}
            </nav>
            <Suspense fallback={<Loader />}>
              <Outlet context={{ project, pid, user, allow, owner, reload: state.reload }} />
            </Suspense>
          </>
        );
      }}
    </Async>
  );
}
