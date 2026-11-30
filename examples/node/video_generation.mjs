const res = await fetch("https://modelpop.dev/v1/videos/generations", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.MODELPOP_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "grok-imagine-video-1.5",
    prompt:
      "Slow dolly-in shot of golden hour mist drifting over a quiet cedar forest lake, cinematic 24fps",
    duration: 5,
    resolution: "720p",
  }),
});

if (!res.ok) {
  throw new Error(`HTTP ${res.status}: ${await res.text()}`);
}
console.log(await res.json());
