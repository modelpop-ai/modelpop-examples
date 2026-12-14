import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.MODELPOP_API_KEY,
  baseURL: "https://modelpop.dev/v1",
});

const resp = await client.chat.completions.create({
  model: "gpt-6.3-astra",
  reasoning_effort: "medium",
  max_completion_tokens: 512,
  messages: [
    { role: "user", content: "Explain unified AI API gateways in 2 sentences." },
  ],
});

console.log(resp.choices[0].message.content);
