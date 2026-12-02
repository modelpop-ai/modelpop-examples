import os
import requests

API_KEY = os.environ["MODELPOP_API_KEY"]

# Unified Midjourney Imagine model: $0.04 per 4-image grid (250 grids / 1,000 images per $10)
MODEL = os.environ.get("MODELPOP_MJ_MODEL", "midjourney-imagine")

resp = requests.post(
    "https://modelpop.dev/v1/images/generations",
    headers={
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
    },
    json={
        "model": MODEL,
        "prompt": (
            "Minimalist Scandinavian architectural studio bathed in golden morning light, "
            "warm oak furniture, unbleached linen textures, 35mm editorial photography "
            "--ar 16:9 --stylize 250"
        ),
        "n": 1,
    },
    # Pooled Midjourney grids typically take 3-9 minutes (gateway sync wait ceiling is 600s)
    timeout=600,
)
resp.raise_for_status()
# Download and persist the returned image URL promptly (~24h retention)
print(resp.json())
