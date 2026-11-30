const res = await fetch("https://modelpop.dev/v1/images/generations", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.MODELPOP_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "gpt-image-2.6-flare",
    prompt:
      "Minimalist studio product photography of a matte cobalt ceramic coffee mug on warm limestone, soft morning light",
    size: "1024x1024",
    n: 1,
  }),
});

if (!res.ok) {
  throw new Error(`HTTP ${res.status}: ${await res.text()}`);
}
console.log(await res.json());
