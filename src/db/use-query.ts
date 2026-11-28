import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useState } from 'react';

export type QueryState<T> =
  { status: 'loading' } | { status: 'error'; error: Error } | { status: 'ready'; data: T };

/**
 * Runs an async database query and re-runs it when `deps` change.
 * Results from an outdated run are ignored.
 */
export function useQuery<T>(
  query: (db: SQLiteDatabase) => Promise<T>,
  deps: readonly unknown[],
): QueryState<T> {
  const db = useSQLiteContext();
  const [state, setState] = useState<QueryState<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    query(db).then(
      (data) => {
        if (active) setState({ status: 'ready', data });
      },
      (error: unknown) => {
        if (active)
          setState({
            status: 'error',
            error: error instanceof Error ? error : new Error(String(error)),
          });
      },
    );
    return () => {
      active = false;
    };
    // The caller lists the inputs the query depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, ...deps]);

  return state;
}
