// Byte-range support for the LP's videos (the only paths routed here: run_worker_first in wrangler.toml).
//
// Workers static assets answer `Range` with 200 + the whole file (no 206 / Content-Range), and
// Safari (macOS/iOS) refuses to play <video> from such a server. The documented fix is to fetch the
// file via env.ASSETS and return the requested bytes ourselves:
// https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests
// Everything else on the site never reaches this script (served directly as static assets).

export default {
  async fetch(request, env) {
    const range = request.headers.get('Range');
    // Fetch the full asset (drop Range/conditional headers so we always get a 200 body to slice).
    const asset = await env.ASSETS.fetch(new Request(request.url, { method: 'GET' }));
    if (!asset.ok) return asset;

    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges', 'bytes');
    const isHead = request.method === 'HEAD';

    if (!range) {
      return new Response(isHead ? null : asset.body, { status: 200, headers });
    }

    const buf = await asset.arrayBuffer();
    const size = buf.byteLength;
    const r = parseRange(range, size);
    if (r === null) {
      // Unparseable / multi-range: ignore Range and send the whole file (RFC 9110 allows this).
      headers.set('Content-Length', String(size));
      return new Response(isHead ? null : buf, { status: 200, headers });
    }
    if (r === 'unsatisfiable') {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' } });
    }
    const [start, end] = r;
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(isHead ? null : buf.slice(start, end + 1), { status: 206, headers });
  },
};

// Single range only ("bytes=a-b", "bytes=a-", "bytes=-n"). Returns [start, end] (inclusive),
// 'unsatisfiable', or null (ignore the header).
export function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start;
  let end;
  if (m[1] === '') {
    const n = Number(m[2]);
    if (n === 0) return 'unsatisfiable';
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
    if (start >= size || start > end) return 'unsatisfiable';
  }
  return [start, end];
}
