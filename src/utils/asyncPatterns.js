// ============================================
// ASYNC PATTERNS TO IMPLEMENT
// ============================================

// Retry each request with a fresh timeout and 1s, 2s, 4s backoff.
export async function fetchWithRetry(url, options = {}, maxRetries = 3) {
  const { timeout = 5000, ...fetchOptions } = options;

  for (let attempt = 0; ; attempt++) {
    try {
      return await fetchWithDeadline(url, timeout, fetchOptions);
    } catch (error) {
      if (attempt >= maxRetries || fetchOptions.signal?.aborted) throw error;
      const delay = 1000 * 2 ** attempt;
      console.log(`Retry attempt ${attempt + 1} after ${delay}ms: ${url}`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

async function fetchWithDeadline(url, timeout, options) {
  const controller = new AbortController();
  const signal = options.signal;
  const cancel = () => controller.abort(signal.reason);
  if (signal?.aborted) cancel();
  else signal?.addEventListener('abort', cancel, { once: true });

  const timer = setTimeout(() => {
    controller.abort(new Error(`Request timed out after ${timeout}ms`));
  }, timeout);

  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) {
      response.body?.cancel().catch(() => {});
      throw new Error(`HTTP ${response.status}`);
    }
    return response;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

class RequestCache {
  constructor(ttl = 60000) {
    this.entries = new Map();
    this.ttl = ttl;
  }

  set(key, value) {
    this.entries.set(key, { value, timestamp: Date.now() });
  }

  get(key) {
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp >= this.ttl) {
      this.entries.delete(key);
      return null;
    }
    return entry.value;
  }

  clear() {
    this.entries.clear();
  }
}

const cache = new RequestCache(15000);
const pendingRequests = new Map();

export async function cachedFetch(url, options = {}) {
  const cached = cache.get(url);
  if (cached !== null) {
    console.log('Cache hit:', url);
    return { ...cached, cached: true };
  }

  if (pendingRequests.has(url)) {
    console.log('Request deduped:', url);
    return pendingRequests.get(url);
  }

  const request = fetchWithRetry(url, options)
    .then(response => response.json())
    .then(data => {
      cache.set(url, data);
      return data;
    })
    .finally(() => pendingRequests.delete(url));

  pendingRequests.set(url, request);
  return request;
}

export function fetchWithTimeout(url, timeout = 5000) {
  return fetchWithDeadline(url, timeout, {});
}

export async function fetchAllParallel(requests) {
  const results = await Promise.allSettled(requests.map(({ url, options }) => cachedFetch(url, options)));
  return Object.fromEntries(requests.map(({ name }, index) => [name, results[index]]));
}

/**
 * TODO: Implement race pattern for fastest response
 *
 * Requirements:
 * 1. Try multiple sources simultaneously
 * 2. Return first successful response
 * 3. Handle case where all fail
 *
 * @param {Array<string>} urls - Array of URLs to race
 * @returns {Promise<any>} - First successful response
 */
export async function getFastestSource(urls) {
  // TODO: Implement using Promise.race
  // For now, just try the first URL
  const response = await fetch(urls[0]);
  return response.json();
}

const pendingResponses = new Map();

export async function dedupedFetch(url, options = {}) {
  if (Object.keys(options).length) return fetch(url, options);
  if (!pendingResponses.has(url)) {
    const request = fetch(url).finally(() => pendingResponses.delete(url));
    pendingResponses.set(url, request);
  }
  const response = await pendingResponses.get(url);
  return response.clone();
}
