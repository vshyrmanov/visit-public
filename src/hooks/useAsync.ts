import { useCallback, useEffect, useState, type DependencyList } from "react";

export type AsyncState<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: unknown };

export type UseAsyncResult<T> = AsyncState<T> & {
  reload: () => void;
  setData: (update: (prev: T) => T) => void;
};

export function useAsync<T>(
  load: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
): UseAsyncResult<T> {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });

    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: "success", data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ status: "error", error });
      },
    );

    return () => controller.abort();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const setData = useCallback((update: (prev: T) => T) => {
    setState((prev) => (prev.status === "success" ? { status: "success", data: update(prev.data) } : prev));
  }, []);

  return { ...state, reload, setData };
}
