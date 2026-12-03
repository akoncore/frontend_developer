import { useAuth } from '../context/AuthContext.jsx';
import { bookings, projects } from '../services/app.js';
import { useAsync } from './useAsync.js';
export function useDashboard(projectList) {
  const { user } = useAuth();
  return useAsync(
    async () =>
      Promise.all(
        projectList.map(async (p) => {
          const [summary, orders] = await Promise.all([
            projects.summary(p, user),
            bookings.forProject(p.id),
          ]);
          return { ...p, ...summary, bookings: orders };
        }),
      ),
    [user.uid, projectList],
  );
}
