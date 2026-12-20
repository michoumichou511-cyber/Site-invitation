/**
 * Requêtes « Range » pour les vidéos : Safari sur iPhone refuse de lire une vidéo si le serveur
 * ne sait pas répondre « 206 Partial Content ». Les fichiers statiques de Cloudflare répondent
 * toujours en entier ; le Worker (worker.ts) passe donc par cette fonction pour les .mp4.
 */
export async function serveWithRange(
  request: Request,
  fetchAsset: (request: Request) => Promise<Response>,
): Promise<Response> {
  const header = request.headers.get("range");
  const plain = new Request(request.url, { method: "GET", headers: { accept: "*/*" } });
  const res = await fetchAsset(plain);
  if (!res.ok) return res;

  const headers = new Headers(res.headers);
  headers.set("accept-ranges", "bytes");
  const match = header ? /^bytes=(\d*)-(\d*)$/.exec(header.trim()) : null;
  if (!match || (match[1] === "" && match[2] === "")) {
    return new Response(request.method === "HEAD" ? null : res.body, { status: 200, headers });
  }

  const body = await res.arrayBuffer();
  const size = body.byteLength;
  let start: number;
  let end: number;
  if (match[1] === "") {
    // « bytes=-500 » : les 500 derniers octets.
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start >= size || start > end) {
    headers.set("content-range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  headers.set("content-length", String(end - start + 1));
  return new Response(request.method === "HEAD" ? null : body.slice(start, end + 1), {
    status: 206,
    headers,
  });
}
