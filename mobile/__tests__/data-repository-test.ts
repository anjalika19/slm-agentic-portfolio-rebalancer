/**
 * Behaviour of src/data/repository.ts: lazy loading, promise caching, errors.
 *
 * The real month table is replaced with fake loaders (jest.fn) so we can count
 * how often each month is actually loaded.
 */
jest.mock('../src/data/month-loaders.generated', () => ({
  monthLoaders: {
    '2024-06-30': jest.fn(() => ({ schema_version: 3, as_of: '2024-06-30' })),
    '2099-01-31': jest.fn(() => ({ schema_version: 99, as_of: '2099-01-31' })),
  },
}));

type Repository = typeof import('../src/data/repository');

/**
 * A fresh copy of the repository (empty cache) plus the fake loaders it uses.
 * jest.isolateModules gives the code inside it its own module registry, so each
 * test starts as if the app had just launched.
 */
function freshRepository() {
  let repo!: Repository;
  let loaders!: Record<string, jest.Mock>;
  jest.isolateModules(() => {
    loaders = require('../src/data/month-loaders.generated').monthLoaders;
    repo = require('../src/data/repository');
  });
  return { repo, loaders };
}

describe('getMonth', () => {
  it('does not load any month until one is asked for', () => {
    const { loaders } = freshRepository();
    expect(loaders['2024-06-30']).not.toHaveBeenCalled();
  });

  it('loads a month once and returns the same promise every time', async () => {
    const { repo, loaders } = freshRepository();

    const first = repo.getMonth('2024-06-30');
    const second = repo.getMonth('2024-06-30');

    // Same object, not just equal data: React's use() depends on this.
    expect(second).toBe(first);
    await expect(first).resolves.toMatchObject({ as_of: '2024-06-30' });
    expect(loaders['2024-06-30']).toHaveBeenCalledTimes(1);
  });

  it('rejects an unknown month with a clear message, without caching the failure', async () => {
    const { repo } = freshRepository();

    const a = repo.getMonth('1999-12-31');
    const b = repo.getMonth('1999-12-31');
    expect(b).not.toBe(a); // a new attempt, not a remembered failure
    // Every rejected promise must be awaited, or Node treats it as an
    // "unhandled rejection" and crashes the test worker.
    await expect(a).rejects.toThrow('No data for month 1999-12-31');
    await expect(b).rejects.toThrow('No data for month 1999-12-31');
  });

  it('rejects data built by a different schema version', async () => {
    const { repo } = freshRepository();
    await expect(repo.getMonth('2099-01-31')).rejects.toThrow(/schema_version 99/);
  });
});

describe('getIndex', () => {
  it('returns the same promise every time', async () => {
    const { repo } = freshRepository();
    const first = repo.getIndex();
    expect(repo.getIndex()).toBe(first);
    await expect(first).resolves.toHaveProperty('schema_version', 3);
  });
});

describe('availableMonths', () => {
  it('lists the months in the table, oldest first', () => {
    const { repo } = freshRepository();
    expect(repo.availableMonths()).toEqual(['2024-06-30', '2099-01-31']);
  });
});
