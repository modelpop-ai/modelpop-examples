import os
import requests

API_KEY = os.environ["MODELPOP_API_KEY"]

resp = requests.post(
    "https://modelpop.dev/v1/images/generations",
    headers={
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
    },
    json={
        "model": "gpt-image-2.6-flare",
        "prompt": "Minimalist studio product photography of a matte cobalt ceramic coffee mug on warm limestone, soft morning light",
        "size": "1024x1024",
        "n": 1,
    },
    timeout=120,
)
resp.raise_for_status()
print(resp.json())
