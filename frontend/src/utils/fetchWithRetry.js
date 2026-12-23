/**
 * Fetch a URL with automatic retries for transient network / cold-start failures.
 */
export async function fetchWithRetry(url, options = {}, retries = 3, delayMs = 2500) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.ok || response.status < 500) {
        return response;
      }
      lastError = new Error(`Request failed with status ${response.status}`);
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      lastError = err;
    }
    if (attempt < retries) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}
