import { afterEach, describe, expect, it, vi } from 'vitest';
import { withTimeout } from '../src/domain/async.js';
import { projectService } from '../src/services/projects.js';

afterEach(() => vi.useRealTimers());

const owner = { uid: 'owner' };
const project = { id: 'p1', ownerId: owner.uid, members: { reader: { perms: [] } } };

describe('project loading', () => {
  it('loads dashboard collections without re-reading the listed project', async () => {
    const db = { get: vi.fn(), list: vi.fn().mockResolvedValue([]) };
    const result = await projectService(db).summary(project, owner);
    expect(db.get).not.toHaveBeenCalled();
    expect(db.list.mock.calls.map(([path]) => path)).toEqual([
      'projects/p1/guests',
      'projects/p1/tasks',
      'projects/p1/expenses',
    ]);
    expect(result).toEqual({ guestList: [], tasks: [], expenses: [] });
  });

  it('never requests financial data for a member without budget permission', async () => {
    const db = { list: vi.fn().mockResolvedValue([]) };
    await projectService(db).summary(project, { uid: 'reader' });
    expect(db.list).toHaveBeenCalledTimes(2);
    expect(db.list).not.toHaveBeenCalledWith('projects/p1/expenses');
    await expect(projectService(db).summary(project, { uid: 'stranger' })).rejects.toThrow(
      'denied',
    );
    expect(db.list).toHaveBeenCalledTimes(2);
  });

  it('shares concurrent reads but rechecks permissions and fetches fresh data afterward', async () => {
    const db = { get: vi.fn().mockResolvedValue(project) };
    const service = projectService(db);
    const reader = { uid: 'reader' };
    const results = await Promise.allSettled([
      service.load('p1', reader),
      service.load('p1', reader, 'budget.view'),
    ]);
    expect(results[0].status).toBe('fulfilled');
    expect(results[1].status).toBe('rejected');
    expect(db.get).toHaveBeenCalledTimes(1);
    db.get.mockResolvedValue({ ...project, members: {} });
    await expect(service.load('p1', reader)).rejects.toThrow('denied');
    expect(db.get).toHaveBeenCalledTimes(2);
  });

  it('allows another read after a failed request', async () => {
    const db = {
      get: vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValue(project),
    };
    const service = projectService(db);
    await expect(service.load('p1', owner)).rejects.toThrow('network');
    await expect(service.load('p1', owner)).resolves.toEqual(project);
  });
});

describe('read timeout', () => {
  it('ends a stalled read and ignores its late result', async () => {
    vi.useFakeTimers();
    let complete;
    const result = withTimeout(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
      100,
    );
    const assertion = expect(result).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(100);
    await assertion;
    complete('late');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('handles synchronous failures and clears timers on success', async () => {
    vi.useFakeTimers();
    await expect(
      withTimeout(() => {
        throw new Error('failure');
      }),
    ).rejects.toThrow('failure');
    await expect(withTimeout(() => 'ready')).resolves.toBe('ready');
    expect(vi.getTimerCount()).toBe(0);
  });
});
