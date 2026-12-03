import { useAuth } from '../context/AuthContext.jsx';
import { can } from '../domain/permissions.js';
import { bookings, projects } from '../services/app.js';
import { useAsync } from './useAsync.js';
export function useDashboard() {
  const { user } = useAuth();
  return useAsync(
    async () =>
      Promise.all(
        (await projects.list(user)).map(async (p) => {
          const [guests, tasks, orders, expenses] = await Promise.all([
            projects.items(p.id, user, 'guests'),
            projects.items(p.id, user, 'tasks'),
            bookings.forProject(p.id),
            can(p, user.uid, 'budget.view') ? projects.items(p.id, user, 'expenses') : [],
          ]);
          return { ...p, guestList: guests, tasks, bookings: orders, expenses };
        }),
      ),
    [user.uid],
  );
}
