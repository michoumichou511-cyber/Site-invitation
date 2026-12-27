// Petit serveur local de l'essai : node design/prototypes/dar-louloua/serveur.mjs  →  http://localhost:4173
// Ne donne accès qu'à ce dossier, à three.js et aux décors d'invitation du site (public/canva), en lecture seule.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));
const THREE = join(ICI, "../../../node_modules/three");
const CANVA = join(ICI, "../../../public/canva");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp" };
const port = Number(process.argv[2] ?? 4173);

createServer(async (req, res) => {
  const chemin = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const [base, suite] = chemin.startsWith("/three/") ? [THREE, chemin.slice(7)] : chemin.startsWith("/canva/") ? [CANVA, chemin.slice(7)] : [ICI, chemin === "/" ? "index.html" : chemin];
  const fichier = normalize(join(base, suite));
  const type = TYPES[extname(fichier)];
  if (!type || !fichier.startsWith(base + sep)) return res.writeHead(404).end();
  try {
    const corps = await readFile(fichier);
    res.writeHead(200, { "content-type": /^text/.test(type) ? `${type}; charset=utf-8` : type, "cache-control": "no-store" }).end(corps);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log(`Dar Lou'lou'a : http://localhost:${port}`));
