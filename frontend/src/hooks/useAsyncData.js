import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../lib/errors.js';

/**
 * Runs an async loader (usually a service call or Promise.all of service calls)
 * and exposes loading / error / data plus a reload function.
 *
 * The loader may return either:
 *   - a service result: { data, error }
 *   - a plain value
 */
export function useAsyncData(loader, deps = []) {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [tick, setTick] = useState(0);
    const loaderRef = useRef(loader);
    loaderRef.current = loader;

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);

        (async () => {
            try {
                const result = await loaderRef.current();
                if (!active) return;

                if (result && typeof result === 'object' && 'data' in result && 'error' in result) {
                    if (result.error) setError(getErrorMessage(result.error));
                    setData(result.data ?? null);
                } else {
                    setData(result ?? null);
                }
            } catch (err) {
                if (active) setError(getErrorMessage(err));
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, tick]);

    const reload = useCallback(() => setTick((value) => value + 1), []);

    return { data, error, loading, reload };
}

/**
 * Loads several service results in parallel and collects their errors.
 * `tasks` is an object of { key: () => Promise<{data,error}> }.
 */
export async function loadAll(tasks) {
    const keys = Object.keys(tasks);
    const results = await Promise.all(keys.map((key) => tasks[key]()));
    const data = {};
    const errors = [];

    keys.forEach((key, index) => {
        const result = results[index];
        if (result && result.error) {
            errors.push(`${key}: ${getErrorMessage(result.error)}`);
            data[key] = result.data ?? [];
        } else {
            data[key] = result?.data ?? [];
        }
    });

    return { data, error: errors.length ? errors.join(' · ') : null };
}
