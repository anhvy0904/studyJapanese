// Opening the app and checking for updates must also work on webviews
// without AbortSignal.timeout. Bound the response body read as well.
export async function fetchAppJson<T>(url: string, credentials: RequestCredentials): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, { cache: 'no-store', credentials, signal: controller.signal });
    if (!response.ok) throw new Error('Không thể tải dữ liệu ứng dụng.');
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
