// GPT Image 2.6 Batch API Example (Node 20+ native fetch, zero dependencies)
// - gpt-image-2.6-flare:    $0.009 (1K/2K) · $0.012 (4K) — 83%-92% below official reference
// - gpt-image-2.6-sunburst: $0.012 (1K/2K) · $0.016 (4K) — 77%-89% below official reference
// - Guide: https://modelpop.dev/blog/how-to-use-gpt-image-2-6-api

const API_KEY = process.env.MODELPOP_API_KEY;
const BASE_URL = (process.env.MODELPOP_BASE_URL || "https://modelpop.dev").replace(/\/+$/, "");

if (!API_KEY) {
  throw new Error("Set MODELPOP_API_KEY before running this script.");
}

const prompts = [
  "Studio product photo of an amber glass serum dropper bottle on wet slate, crisp highlights",
  "Minimalist Scandinavian reading lamp on warm oak desk, editorial interior photography",
];

const results = await Promise.all(
  prompts.map(async (prompt) => {
    const res = await fetch(`${BASE_URL}/v1/images/generations`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-image-2.6-flare", // or "gpt-image-2.6-sunburst" ($0.012 1K/2K, $0.016 4K)
        prompt,
        resolution: "2K", // "1K" | "2K" | "4K"
        n: 1,
      }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    }
    return res.json();
  })
);

console.log(`Generated ${results.length} images with gpt-image-2.6-flare ($0.009/img @ 2K).`);
console.log(JSON.stringify(results, null, 2));
