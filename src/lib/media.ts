import "server-only";
import { getEnv } from "@/db";

export type MediaKind = "photo" | "musique" | "recu" | "youyou";

const LIMITS: Record<MediaKind, { maxBytes: number; types: string[] }> = {
  // Photos déjà compressées en WebP (1600 px) dans le navigateur.
  photo: { maxBytes: 2 * 1024 * 1024, types: ["image/webp", "image/jpeg", "image/png"] },
  musique: { maxBytes: 3 * 1024 * 1024, types: ["audio/mpeg"] },
  // Youyou d'un invité : 8 secondes au plus (WebM, MP4 ou Ogg selon le téléphone).
  youyou: { maxBytes: 400 * 1024, types: ["audio/webm", "audio/mp4", "audio/ogg"] },
  // Reçu BaridiMob / CCP : photo ou PDF, 5 Mo max.
  recu: {
    maxBytes: 5 * 1024 * 1024,
    types: ["image/webp", "image/jpeg", "image/png", "application/pdf"],
  },
};

const EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
  "audio/mpeg": "mp3",
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
};

/** Type réel d'après les premiers octets (on ne croit pas l'extension ni le navigateur). */
export function sniffMime(bytes: Uint8Array): string | null {
  const b = bytes;
  const ascii = (from: number, len: number) => String.fromCharCode(...b.slice(from, from + len));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 3) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "image/webp";
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "audio/webm";
  if (ascii(4, 4) === "ftyp") return "audio/mp4";
  if (ascii(0, 4) === "OggS") return "audio/ogg";
  if (ascii(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "audio/mpeg";
  return null;
}

export type FileMeta = { contentType: string };

export type StoredFile = { key: string; mimeType: string; sizeBytes: number };

/**
 * Vérifie et range un fichier dans le stockage (Workers KV, binding FILES).
 * - public/… : photos et musiques des invitations, servies avec un cache d'un an.
 * - private/… : reçus de paiement (admin) et youyous (famille, par /api/youyou).
 */
export async function storeFile(file: File, kind: MediaKind, folder: string): Promise<StoredFile> {
  const limit = LIMITS[kind];
  if (file.size === 0 || file.size > limit.maxBytes) throw new MediaError("size");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffMime(bytes.subarray(0, 16));
  if (!mime || !limit.types.includes(mime)) throw new MediaError("type");
  const visibility = kind === "recu" || kind === "youyou" ? "private" : "public";
  const key = `${visibility}/${folder}/${crypto.randomUUID()}.${EXT[mime]}`;
  const env = await getEnv();
  await env.FILES.put(key, bytes, { metadata: { contentType: mime } satisfies FileMeta });
  return { key, mimeType: mime, sizeBytes: bytes.byteLength };
}

export async function deleteFiles(keys: string[]) {
  if (keys.length === 0) return;
  const env = await getEnv();
  await Promise.all(keys.map((k) => env.FILES.delete(k)));
}

/** URL publique d'un fichier stocké (servi par /api/media). */
export const mediaUrl = (key: string) => `/api/media/${key}`;

export class MediaError extends Error {
  constructor(public reason: "size" | "type") {
    super(`media:${reason}`);
  }
}
