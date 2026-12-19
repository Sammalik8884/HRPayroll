import api from '@/lib/api';

function extractFileName(disposition: string | undefined, fallback: string): string {
  if (!disposition) return fallback;
  const utfMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch?.[1]) return decodeURIComponent(utfMatch[1]);
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] || fallback;
}

export async function downloadFile(
  url: string,
  params?: Record<string, unknown>,
  fallbackName = 'download'
): Promise<void> {
  try {
    const res = await api.get<Blob>(url, { params, responseType: 'blob' });
    const disposition = res.headers['content-disposition'] as string | undefined;
    const filename = extractFileName(disposition, fallbackName);
    const blobUrl = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
  } catch (err: unknown) {
    const axiosErr = err as { response?: { data?: Blob } };
    if (axiosErr?.response?.data instanceof Blob) {
      const text = await axiosErr.response.data.text();
      try {
        const parsed = JSON.parse(text) as { message?: string; errors?: string[] };
        const msg = parsed.errors?.length ? parsed.errors.join('; ') : parsed.message;
        throw new Error(msg || 'Download failed');
      } catch (inner) {
        if (inner instanceof Error && !(inner instanceof SyntaxError)) throw inner;
        throw new Error(text || 'Download failed');
      }
    }
    throw err;
  }
}
