// MiniMax-H3 Video API Example (Node 20+ native fetch, zero dependencies)
// - MiniMax-H3 (768P-2K): $0.037/s (768P) · $0.049/s (1080P) · $0.061/s (2K), up to 9 free ref images
// - Need 4K? Use model: "MiniMax-H3-Max" ($0.076-$0.144/s across 768P-4K, first 5 ref images free)
// - Guide: https://modelpop.dev/blog/how-to-use-minimax-h3-api

const API_KEY = process.env.MODELPOP_API_KEY;
const BASE_URL = (process.env.MODELPOP_BASE_URL || "https://modelpop.dev").replace(/\/+$/, "");

if (!API_KEY) {
  throw new Error("Set MODELPOP_API_KEY before running this script.");
}

const headers = {
  Authorization: `Bearer ${API_KEY}`,
  "Content-Type": "application/json",
};

const submitRes = await fetch(`${BASE_URL}/v2/video_generation`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    model: "MiniMax-H3",
    content: [
      {
        type: "text",
        text: "Slow aerial push-in over misty emerald rice terraces at golden sunrise, cinematic 24fps",
      },
    ],
    resolution: "1080P", // 768P ($0.037/s) | 1080P ($0.049/s) | 2K ($0.061/s)
    duration: 6,
    ratio: "16:9",
  }),
});

if (!submitRes.ok) {
  throw new Error(`Submit failed (${submitRes.status}): ${await submitRes.text()}`);
}

const { task_id: taskId } = await submitRes.json();
console.log(`Submitted MiniMax-H3 task_id=${taskId}`);

const deadline = Date.now() + 600_000;
while (Date.now() < deadline) {
  const pollRes = await fetch(`${BASE_URL}/v2/query/video_generation/${taskId}`, { headers });
  if (!pollRes.ok) {
    throw new Error(`Poll failed (${pollRes.status}): ${await pollRes.text()}`);
  }
  const body = await pollRes.json();
  const status = String(body.status || "").toLowerCase();
  if (["success", "succeeded", "completed", "done"].includes(status)) {
    console.log("Completed:", JSON.stringify(body, null, 2));
    break;
  }
  if (["fail", "failed", "failure", "error", "cancelled", "expired"].includes(status)) {
    throw new Error(`MiniMax-H3 task ${taskId} failed (auto-refunded $0): ${JSON.stringify(body)}`);
  }
  await new Promise((r) => setTimeout(r, 6000));
}
