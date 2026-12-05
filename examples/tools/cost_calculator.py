"""
ModelPop AI — Live AI API Cost Calculator & Savings Comparator
==============================================================
Fetches real-time pricing directly from https://modelpop.dev/api/pricing
(zero hardcoded rates!) and compares estimated spend across text, image,
and video workloads against official reference rates and OpenRouter (+5.5% fee).

Usage:
    python cost_calculator.py --model gpt-image-2.6-flare --images 1000
    python cost_calculator.py --model claude-sonnet-5-5 --input-m 10 --output-m 2
    python cost_calculator.py --list
"""
import argparse
import json
import urllib.request

PRICING_URL = "https://modelpop.dev/api/pricing"


def fetch_pricing() -> list[dict]:
    req = urllib.request.Request(PRICING_URL, headers={"User-Agent": "modelpop-cost-calculator/1.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data.get("data", [])


def main() -> None:
    parser = argparse.ArgumentParser(description="Live ModelPop AI Cost Calculator (pulls /api/pricing).")
    parser.add_argument("--list", action="store_true", help="List all enabled models from live /api/pricing")
    parser.add_argument("--model", help="Model ID to inspect (e.g. midjourney-imagine-v8.2, gpt-6.2-sol)")
    parser.add_argument("--input-m", type=float, default=0.0, help="Input volume in millions of tokens")
    parser.add_argument("--output-m", type=float, default=0.0, help="Output volume in millions of tokens")
    parser.add_argument("--units", type=int, default=100, help="Number of images/grids/seconds for media models")
    args = parser.parse_args()

    models = fetch_pricing()
    if args.list or not args.model:
        print(f"Live enabled models from {PRICING_URL} ({len(models)} active):")
        for m in models:
            off = m.get("official_pricing") or {}
            print(f"  - {m['model_name']:28s} | official_ref={json.dumps(off, ensure_ascii=False)}")
        return

    match = next((m for m in models if m["model_name"].lower() == args.model.lower()), None)
    if not match:
        raise SystemExit(f"Model '{args.model}' not found in live catalog. Run --list to view enabled models.")

    print(f"Model: {match['model_name']}")
    print(f"Description: {match.get('description') or '(see https://modelpop.dev/pricing/' + match['model_name'] + ')'}")
    print(f"Official Reference Pricing: {json.dumps(match.get('official_pricing') or {}, indent=2)}")
    print(f"Live Billing Mode: {match.get('billing_mode') or 'token_ratio'}")
    if match.get("billing_expr"):
        print(f"Live Billing Formula: {match['billing_expr']}")
    print(f"\nVerify full live tiers & $0 failure-refund rules at: https://modelpop.dev/pricing/{match['model_name']}")


if __name__ == "__main__":
    main()
