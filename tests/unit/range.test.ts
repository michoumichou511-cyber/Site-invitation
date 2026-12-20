import { describe, expect, it } from "vitest";
import { serveWithRange } from "@/lib/range";

const bytes = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));
const asset = async () =>
  new Response(bytes, { status: 200, headers: { "content-type": "video/mp4" } });
const ask = (range?: string) =>
  serveWithRange(
    new Request("https://x.test/demos/a/phone.mp4", { headers: range ? { range } : {} }),
    asset,
  );

describe("serveWithRange", () => {
  it("renvoie tout le fichier sans Range et annonce qu'on peut le découper", async () => {
    const res = await ask();
    expect(res.status).toBe(200);
    expect(res.headers.get("accept-ranges")).toBe("bytes");
    expect((await res.arrayBuffer()).byteLength).toBe(100);
  });

  it("répond 206 avec la bonne tranche", async () => {
    const res = await ask("bytes=10-19");
    expect(res.status).toBe(206);
    expect(res.headers.get("content-range")).toBe("bytes 10-19/100");
    expect(new Uint8Array(await res.arrayBuffer())[0]).toBe(10);
  });

  it("gère « bytes=0- » (Safari demande souvent 0-1 puis la suite)", async () => {
    const a = await ask("bytes=0-1");
    expect(a.headers.get("content-range")).toBe("bytes 0-1/100");
    const b = await ask("bytes=90-");
    expect(b.headers.get("content-range")).toBe("bytes 90-99/100");
  });

  it("gère les derniers octets et refuse une plage hors fichier", async () => {
    const tail = await ask("bytes=-10");
    expect(tail.headers.get("content-range")).toBe("bytes 90-99/100");
    const out = await ask("bytes=500-600");
    expect(out.status).toBe(416);
  });
});
