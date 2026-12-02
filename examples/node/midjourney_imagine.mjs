// Choose "midjourney-imagine-economy" ($0.029/grid, 344 grids per $10)
// or "midjourney-imagine-fast" ($0.04/grid, 250 rapid Fast GPU grids per $10)
const model = process.env.MODELPOP_MJ_MODEL || "midjourney-imagine-fast";

const res = await fetch("https://modelpop.dev/v1/images/generations", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.MODELPOP_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model,
    prompt:
      "Minimalist Scandinavian architectural studio bathed in golden morning light, warm oak furniture, unbleached linen textures, 35mm editorial photography --ar 16:9 --stylize 250",
  }),
});

if (!res.ok) {
  throw new Error(`HTTP ${res.status}: ${await res.text()}`);
}
console.log(await res.json());
