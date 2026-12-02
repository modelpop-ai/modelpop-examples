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
    },
    timeout=180,
)
resp.raise_for_status()
print(resp.json())
