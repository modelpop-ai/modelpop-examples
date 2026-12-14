import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["MODELPOP_API_KEY"],
    base_url="https://modelpop.dev/v1",
)

resp = client.chat.completions.create(
    model="gpt-6.3-astra",
    reasoning_effort="medium",
    max_completion_tokens=512,
    messages=[
        {"role": "system", "content": "You are a concise engineering assistant."},
        {"role": "user", "content": "List 3 benefits of a unified pay-as-you-go AI API gateway."},
    ],
)

print(resp.choices[0].message.content)
