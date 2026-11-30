import os
import requests

API_KEY = os.environ["MODELPOP_API_KEY"]

resp = requests.post(
    "https://modelpop.dev/v1/videos/generations",
    headers={
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
    },
    json={
        "model": "grok-imagine-video-1.5",
        "prompt": "Slow dolly-in shot of golden hour mist drifting over a quiet cedar forest lake, cinematic 24fps",
        "duration": 5,
        "resolution": "720p",
    },
    timeout=120,
)
resp.raise_for_status()
print(resp.json())
