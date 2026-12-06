# PickleEngine — gathered facts (read-only, 2026-12-06)

Sources are paths relative to the repo root of the PickleEngine source tree.
Machine hostnames, users, e-mails and SSH routes are deliberately left out
("lab machine" = the clean non-desktop 5090 box, "desktop" = the 5090 that also runs
the local model server). No numbers are invented; anything the docs do not state
is marked NOT FOUND.

---

## Corrections after review (2026-12-06)

These notes are kept as the page's original input. A review against the engine's
result files found three places where they were wrong, and the page was corrected:

- **"Previous best" column (section 3).** The values copied from the results matrix
  (SVG 1225, CodeGen 1034, Prose 586, Prefill 19985, Real decode 824.6, Real chat 696.2,
  Real code 846.2, Real mixed 956.9) are not found in any recorded result file. The lab
  machine's best-results file as it stood before the current build records SVG 1268,
  CodeGen 1036, LongCode 1084, Chat 658, Prose 602, Prefill 19981, Real decode 825.3,
  Real chat 706.6, Real code 836.0, Real mixed 982.9. The page uses these, which gives
  real decode +3.2 % (not +3.3 %) and smaller gains for SVG, Prose, Real chat and Real
  mixed. The current-build column was correct.
- **Gates (sections 2 and 8).** The frozen-reference KL / argmax / perplexity gates and
  the end-of-sequence probe are a design that is not implemented yet. The rule the loop
  applies today: quality holds (QA at least 19/20, code at least 4/5, correct greedy
  output), the target metric improves, and no other metric gets more than 3 % worse.
  The state hash is implemented and recorded with new benchmark results.
- **NOTICE (section 6).** The modifications that NOTICE states are qwengine's changes to
  the projects it derives from, not the fork's changes.

---

## 1. What it is

PickleEngine is a C++20 / CUDA inference engine that runs one open model,
Qwen4-35B-A3B in NVFP4 quantisation, on a single RTX 5090 (README.md:6, README.md:8).
It is a research fork of the engine `qwengine` (Apache-2.0) by satellitedown and is
built to combine the decode, prefill and prose speeds of qwengine, Basalt, Strata and
llama.cpp in one engine (README.md:3).
It serves the model as an OpenAI-compatible HTTP server and is improved continuously by
an autonomous "Ralph loop" benchmark loop, so the running server is updated by the loop
itself (README.md:19, RALPH.md:1–12).

## 2. What makes it different

- **Loads Hugging Face safetensors directly, no offline repack**: ~4.0 s cold load; the
  PLE table is `mmap`'d from host RAM instead of converted (README.md:8, README.md:12).
- **DFlash2 block-diffusion speculative decoding plus MTP and prompt lookup**, in one
  cost-model policy, with 100 % bit-exact greedy parity (README.md:13, README.md:18).
- **The whole MoE stack stays in VRAM** (40 layers × 256 NVFP4 experts, 16.88 GiB) and the
  19.07 GiB FP8 PLE table stays in RAM, which is what buys 256K context in 32 GB
  (README.md:14, README.md:16, README.md:17).
- **Measured, not claimed, gains over the previous best engine**: on the clean lab machine
  real decode +3.3 %, prefill +30.3 %, and no metric loses
  (results/MATRIX-2026-12-06.md:19, :18, :55).
- **A "living" self-optimising loop with gates**: frozen-reference KL / argmax / PPL gates,
  EOS termination probe, QA 20/20 + code 5/5 downstream gate, a `pickle-identity` state
  hash and an r0–r6 action ladder for every change
  (docs/LIVING-ARCHITECTURE.md:31, :40–46, :52–56; RALPH.md:13–31).
- **Two-machine topology**: the loop *finds* wins on a clean lab 5090 (Track A) and only
  *confirms* them on the desktop 5090 (Track B), and reports itself as a strict superset of
  upstream qwengine (docs/RESOURCES.md:18, :25, :29, :20; docs/COMPETITOR-WINS.md:84).

## 3. Benchmark table — copied exactly from results/MATRIX-2026-12-06.md:7–24

Source section heading in the file names the lab machine ("<hostname> (lab)"); its table
content is copied verbatim here, and only that hostname is left out of this page.

### Lab machine (clean GPU — the trustworthy numbers)

Column names are the file's own (Swedish): "Gammal best" = previous best engine, "Ny motor"
= new engine.

| Metric        | Gammal best | Ny motor | Δ |
|---------------|------------:|---------:|---|
| QA            | 20/20       | 20/20    | = |
| Code          | 5/5         | 5/5      | = |
| SVG           | 1225        | **1269** | +3.6 % |
| CodeGen       | 1034        | **1081** | +4.5 % |
| LongCode      | 1084        | **1150** | +6.1 % |
| Chat          | 658         | **687**  | +4.4 % |
| Prose         | 586         | **607**  | +3.6 % |
| Prefill       | 19985       | **26035**| +30.3 % |
| **Real decode** | 824.6     | **852.1**| +3.3 % |
| Real chat     | 696.2       | **717.4**| +3.0 % |
| Real code     | 846.2       | **874.4**| +3.3 % |
| Real mixed    | 956.9       | **986.2**| +3.1 % |

Provenance and units, per number:

- The matrix states its own source: `results/best-lab.json (file name redacted: it contains the lab hostname)`, tag
  `wezgine-boost-noinline`, versus the previous best (results/MATRIX-2026-12-06.md:24).
- Every row value above equals the matching key in `results/best-lab.json (file name redacted: it contains the lab hostname)`
  (`qa` 20, `code` 5, `svg` 1269, `codegen` 1081, `longcode` 1150, `chat` 687,
  `prose` 607, `prefill` 26035, `real` 852.1, `real_chat` 717.4, `real_code` 874.4,
  `real_mixed` 986.2 — results/best-lab.json (file name redacted: it contains the lab hostname):1–14, tag at :13).
- **Units as the docs define them**: SVG / CodeGen / LongCode / Chat / Prose are decode
  throughput in **tok/s** on fixed prompts (docs/RESEARCH.md:8; benchmark computes the
  median decode rate, bench/bench.py:184), Prefill is **tok/s** (bench/bench.py:217),
  QA is correct answers out of 20 and Code is tasks passed out of 5 (bench/bench.py:181),
  and the `Real *` rows are **tok/s under real settings** (sampling + thinking, 4 seeds,
  median per workload, `real` = geomean — bench/bench.py:62–63, :185, :188).
- The Δ column is the file's own arithmetic (results/MATRIX-2026-12-06.md:13–22), e.g.
  prefill 19985 → 26035 = +30.3 % (:18).
- Same-machine rule: numbers may only be compared within one machine
  (docs/RESOURCES.md:20).

**Desktop numbers and why they are noisy** (results/MATRIX-2026-12-06.md:26–41):
desktop real decode went ~540–585 → **~700** tok/s and prefill 13132 → 23132 tok/s, but
SVG 1275 → 1093 and CodeGen 1047 → 954 are marked "brus" (noise) because the desktop GPU
is shared with the desktop shell (quickshell) and other GPU work, which steals up to 15 %,
plus P0/P1 clock swings, so
those two rows sit inside the noise band while the lab measured the same levers up
(results/MATRIX-2026-12-06.md:32, :33, :37, :40–41).

## 4. How to use it

**Install (one line, from README.md:40–45)** — the script in this repo clones *upstream*
`satellitedown/qwengine`, not the fork (get.sh:10–11), so the honest install path for a fork
checkout is to run its own installer in place:

```bash
# option A: upstream one-liner (README.md:45)
curl -fsSL https://raw.githubusercontent.com/satellitedown/qwengine/main/get.sh | bash
# what get.sh does: clone to ~/qwengine (or $QWENGINE_DIR), then exec bash setup.sh (get.sh:10, :39)

# option B: in a checkout of this repo
bash setup.sh            # interactive menu (setup.sh:8)
```

Menu (setup.sh:8): **1** install software + private CUDA 13.4 toolkit + build + download
model, **2** download/resume the model, **3** start the server in the foreground,
**4** (or `bash setup.sh --update`) update + rebuild, **5** install the `qwengine` command
(`~/.local/bin/qwengine`). Reuse an existing download with `QWENGINE_MODEL_DIR=/path`
(setup.sh:8; README.md:49).

Server control with the installed CLI (README.md:51–57):

```bash
qwengine start    # systemd user unit, default http://127.0.0.1:8004/v1 (README.md:52, scripts/qwengine:42)
qwengine status
qwengine logs -f
qwengine stop
qwengine update
```

Manual build and direct binaries (README.md:65–78, :109–116):

```bash
cmake --preset release -DCMAKE_CUDA_COMPILER=/opt/cuda/bin/nvcc
cmake --build build -j
./build/apps/qwengine-serve --model-dir /path/to/qwen4-nvfp4 --dflash-dir /path/to/qwen4-dflash2 \
  --host 127.0.0.1 --port 8004 --ctx 262144
```

**HTTP API**: `GET /health`, `GET /v1/models`, `POST /v1/chat/completions` with SSE
streaming, `reasoning_effort`, `enable_thinking`, `tools`, `timings_per_token`
(README.md:118–122; README.md:19).

Live check against the running local server (`curl -s http://127.0.0.1:8090/v1/models`,
this session, GET /health → HTTP 200):

```json
{"data":[{"created":1796561699,"id":"qwen4-35b-a3b","max_model_len":262144,"object":"model","owned_by":"qwengine"}],"object":"list"}
```

That is the OpenAI `/v1/models` envelope (`object: "list"`, per-model `object: "model"`,
`id`, `created`, `owned_by`), plus one extra field `max_model_len`; the docs and the
endpoint set make it **OpenAI-compatible** (README.md:19, README.md:118–122). Note the
served port here is 8090, while the CLI default in README/`scripts/qwengine` is 8004
(scripts/qwengine:42) — the port is configuration, not the API shape.

## 5. Hardware / software requirements

- NVIDIA Blackwell GPU, `sm_120a`, e.g. RTX 5090, **≥ 32 GB VRAM**, **driver ≥ 580**
  (README.md:61).
- **≥ 32 GB system RAM**, 64 GB recommended so the 20.5 GB PLE table stays in the page
  cache (README.md:62).
- **Linux x86_64**, `git`, `curl`, a **C++20** compiler, GCC ≤ 16 for CUDA 13.4
  (README.md:63); get.sh refuses anything but Linux x86_64 (get.sh:13–16).
- CUDA **13.4** private toolkit is pulled by the installer via `uv`; no system CUDA or
  Python/PyTorch is needed (README.md:42, scripts/install.sh:15–19).
- Disk: about **46.9 GB** model files plus about **3 GB** software (setup.sh:245);
  the model is listed as 46.1 GB in README.md:42.
- VRAM actually used: 21.19–21.45 GiB at 8K–33K ctx, 23.85 GiB at 256K ctx (README.md:38).
- Optional: a DFlash2 drafter directory (`--dflash-dir`); MTP head is used when it is
  omitted (README.md:13, README.md:139).

## 6. License and attribution

- License: **Apache License 2.0** (LICENSE:1–2; README.md:148) — verbatim Apache-2.0 text,
  unchanged (NOTICE:6).
- Required attribution to upstream **satellitedown/qwengine**: the project states it is a
  research fork of qwengine (Apache-2.0) (README.md:3), and NOTICE keeps the upstream
  `qwengine` notice and the chain it derives from — fngine, ingine, Cinference and
  NInfer, each Apache-2.0 with its source URL — plus the vendored dependency notices
  (NOTICE:1–24, vendored dependencies from NOTICE:31). Apache-2.0 itself requires keeping the
  notices and stating changes; NOTICE does state the modifications (NOTICE:25).
- Note: the fork's NOTICE header still reads "qwengine", not "PickleEngine" (NOTICE:1–3) —
  a rebranding gap, not a licensing one.

## 7. Repo visibility

- `gh repo view jojomondag/pickle-engine --json visibility` on 2026-12-06: **PRIVATE**. URL
  https://github.com/jojomondag/pickle-engine; license shown by GitHub: **Apache-2.0**.
  (Details of how this was checked are left out of the public copy.)
- Upstream is `https://github.com/satellitedown/qwengine` (git remote `upstream`).

## 8. The "living engine" self-optimising loop

The slow loop is the Ralph loop: each iteration an agent picks one lever, implements it on a
branch, benchmarks it with `bench/pickle-bench <tag>` on the clean lab 5090 and keeps it only
if quality holds and no greedy metric drops > 3 % — otherwise the branch is dropped
(RALPH.md:13–31; docs/RESOURCES.md:25–27). What makes it "living" is the gate set plus state
identity: candidates must clear frozen-reference PPL ≤ 1.05, mean KL ≤ 0.05, argmax
agreement ≥ 0.88/0.90, an EOS-before-cap probe, QA 20/20 and code 5/5, and every result
carries a `SHA256[:16](Fsrc, Ccfg, Dlock, Ttopo, Aweights, Phw)` identity so a revert is a
restore-identity (docs/LIVING-ARCHITECTURE.md:31, :40–46, :52–56). The fast loop is the live
server, whose DFlash2 confidence controller picks verification width per round from measured
cost, and the two loops share one identity, one r0–r6 action ladder and one gate
(docs/LIVING-ARCHITECTURE.md:206–215).

**GPU time per iteration / per night:** the docs give **no** total budget or per-night GPU-hour
figure — NOT FOUND. The only durations stated are a per-lever bench of **~30 min** for one
roadmap item (docs/NIGHT-ROADMAP.md:40), a **2400 s** bash timeout around
`bench/pickle-bench` (RALPH.md:28), and the desktop validator re-benching **every ~40 min**
(docs/NIGHT-ROADMAP.md:19).
