// Small fetch wrapper that normalises the backend's mixed response shapes.
// Always resolves (never throws) to { ok, status, data, error }.
export const request = async (url, { method = 'GET', body, token, signal, timeout = 30000 } = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let data = null;
    const text = await res.text();
    if (text) {
      try { data = JSON.parse(text); } catch { data = text; }
    }

    const failed =
      !res.ok ||
      (data && typeof data === 'object' && !Array.isArray(data) && (data.error || data.status === 'FAILED'));

    if (failed) {
      let msg = data && typeof data === 'object' ? data.error || data.message : null;
      if (Array.isArray(msg)) msg = msg.filter(Boolean).join(' ');
      msg =
        msg ||
        (res.status === 401 ? 'Your session has expired. Please sign in again.' : 'Something went wrong. Please try again.');
      return { ok: false, status: res.status, data, error: typeof msg === 'string' ? msg : 'Request failed.' };
    }
    return { ok: true, status: res.status, data, error: null };
  } catch (err) {
    const aborted = err?.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      data: null,
      error: aborted
        ? 'The request took too long. Please check your connection and try again.'
        : 'Could not reach the server. Please check your connection.',
    };
  } finally {
    clearTimeout(timer);
  }
};
