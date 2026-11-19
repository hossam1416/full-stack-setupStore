"use client";

import { useEffect, useState } from "react";

// Runs a request and keeps its result in state.
//   const { data, loading, error } = useApi(() => productService.list({ limit: 4 }));
// The request runs once; pass `deps` to run it again when they change
// (e.g. useApi(() => productService.list(query), [query])).
// While a new request is running, `loading` is true and `data` still holds the previous
// answer, so the page can keep showing it (faded, with a spinner...) instead of flashing empty.
export function useApi(request, deps = []) {
  const key = JSON.stringify(deps);
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let cancelled = false; // ignore the answer if the deps changed again or the component is gone

    request()
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState({ key, data: null, error }));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the caller's deps
  }, [key]);

  return { data: state.data, error: state.error, loading: state.key !== key };
}
