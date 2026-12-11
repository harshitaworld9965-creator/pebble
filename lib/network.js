// Bound the whole operation, including auth waits and response body reads.
export async function withDeadline(operation, ms, message, externalSignal) {
  const controller = new AbortController();
  let timer;
  const cancel = () => controller.abort(externalSignal.reason);
  if (externalSignal?.aborted) cancel();
  else externalSignal?.addEventListener('abort', cancel, { once: true });
  try {
    return await Promise.race([
      Promise.resolve().then(() => operation(controller.signal)),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(Object.assign(new Error(message), { status: 504 }));
          controller.abort();
        }, ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', cancel);
  }
}

export function boundedFetch(fetcher, ms = 30000) {
  return (url, options = {}) => withDeadline(async (signal) => {
    const response = await fetcher(url, { ...options, signal });
    // fetch() resolves at headers; a dropped mobile connection can stall the body.
    const body = await response.arrayBuffer();
    return new Response(body.byteLength ? body : null, {
      status: response.status, statusText: response.statusText, headers: response.headers,
    });
  }, ms, 'The connection took too long. Please try again.', options.signal);
}
