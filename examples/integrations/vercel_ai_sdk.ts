// Vercel AI SDK (@ai-sdk/openai) integration with ModelPop AI (https://modelpop.dev/v1)
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

const modelpop = createOpenAI({
  baseURL: "https://modelpop.dev/v1",
  apiKey: process.env.MODELPOP_API_KEY,
});

const { text } = await generateText({
  model: modelpop("gpt-6.2-astra"),
  prompt: "Explain why prepaid non-expiring AI API credits reduce wasted SaaS spend.",
});

console.log(text);
