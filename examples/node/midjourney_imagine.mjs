// Unified Midjourney Imagine model: $0.04 per 4-image grid (250 grids / 1,000 images per $10)
const model = process.env.MODELPOP_MJ_MODEL || "midjourney-imagine";

const res = await fetch("https://modelpop.dev/v1/images/generations", {
  method: "POST",
  // Pooled Midjourney grids typically take 3-9 minutes (gateway sync wait ceiling is 600s)
  signal: AbortSignal.timeout(600_000),
  headers: {
    Authorization: `Bearer ${process.env.MODELPOP_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model,
    prompt:
      "Minimalist Scandinavian architectural studio bathed in golden morning light, warm oak furniture, unbleached linen textures, 35mm editorial photography --ar 16:9 --stylize 250",
    n: 1,
  }),
});

if (!res.ok) {
  throw new Error(`HTTP ${res.status}: ${await res.text()}`);
}
// Download and persist the returned image URL promptly (~24h retention)
console.log(await res.json());
