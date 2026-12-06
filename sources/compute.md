# What your money buys in GPU time

**Price used: $0.67 per GPU-hour** — the median on-demand RTX 5090 price on Vast.ai,
quoted in `pickle-engine/docs/RESOURCES.md` ("Vast.ai (the site): 5090 from $0.39/hr,
median $0.67/hr, ~419 on-demand offers, ~1,093 GPUs, per-second billing, storage and
bandwidth extra"), dated **2026-12-06**.

Honest note on the source: the repo records no actual Vast.ai rental yet — no invoice,
script or note stores a paid rate, so $0.67 is the documented marketplace median, not a
receipt. If the price is unknown at page time, the conservative fallback is $0.66/h
(that figure gives $5 → 6.8 h, $25 → 36.2 h). The floor on offer was $0.39/h.

## The formula

```
gpu_hours = (amount * 0.97 - 0.30) / price_per_hour
price_per_hour = 0.67
```

Ko-fi takes 0% on one-off donations; the payment processor (PayPal/Stripe) takes roughly
3% + $0.30 per payment. That 3% + $0.30 is an **assumption** stated here, not a Ko-fi fee.

## The table (hours rounded DOWN to 1 decimal)

| Donation | Net after fees | GPU-hours |
|---|---|---|
| $3 | $2.61 | 3.8 h |
| $5 | $4.55 | 6.7 h |
| $10 | $9.40 | 14.0 h |
| $25 | $23.95 | 35.7 h |
| $50 | $48.20 | 71.9 h |
| $100 | $96.70 | 144.3 h |

## What an hour means in engine terms

NOT FOUND. The repo docs state the loop's shape but not its wall-clock cost: one lever per
iteration, each bench run capped by `bash timeout 2400 s` on the A/B lab, and the desktop
validator benches about every ~40 minutes (`docs/NIGHT-ROADMAP.md`). Neither
`docs/LIVING-ENGINE.md` nor `docs/NIGHT-ROADMAP.md` states how long one optimize/benchmark
iteration takes end to end, or how many GPU-hours a night run consumes, so no
"about N iterations" figure is claimed here.

## Honesty note

Prices move: $0.67/h was the 2026-12-06 median and the market has listed 5090s from
$0.39/h to well above the median, so the same donation buys more or fewer hours tomorrow.
Storage and bandwidth cost a little extra on top of the hourly rate, and every dollar goes
to the maintainer's Vast.ai credit, spent only on GPU rental for this engine.
