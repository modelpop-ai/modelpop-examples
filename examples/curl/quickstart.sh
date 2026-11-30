#!/usr/bin/env bash
set -euo pipefail

: "${MODELPOP_API_KEY:?Set MODELPOP_API_KEY first}"

echo "=== 1. Chat Completion (gpt-6.2-astra) ==="
curl -sS https://modelpop.dev/v1/chat/completions \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-6.2-astra",
    "messages": [{"role": "user", "content": "Say hello from ModelPop AI in one sentence."}]
  }'
echo ""

echo "=== 2. Image Generation (gpt-image-2.6-flare) ==="
curl -sS https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-image-2.6-flare",
    "prompt": "Minimalist studio product photography of a matte cobalt ceramic coffee mug on warm limestone, soft morning light",
    "size": "1024x1024",
    "n": 1
  }'
echo ""

echo "=== 3. Video Generation (grok-imagine-video-1.5) ==="
curl -sS https://modelpop.dev/v1/videos/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "grok-imagine-video-1.5",
    "prompt": "Slow dolly-in shot of golden hour mist drifting over a quiet cedar forest lake, cinematic 24fps",
    "duration": 5,
    "resolution": "720p"
  }'
echo ""
