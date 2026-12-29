# Measured Lab Benchmarks & Methodology

This document summarizes the primary lab measurements backing the [Local AI Hardware Matrix](https://nandotheessen.github.io/local-ai-hardware-matrix/) and [`data/matrix.json`](../data/matrix.json). All raw per-run JSONL logs, hardware fingerprints, and interactive HTML dashboards are published in [`NandoTheessen/local-ai-benchmarks`](https://github.com/NandoTheessen/local-ai-benchmarks).

---

## 1. Measurement Integrity & Anti-Gaming Rules

1. **Cold-Nonce Prefills:** Every cold context ladder (`2K` up to `965K`) uses a unique nonce prefix so prefix caches cannot inflate prefill speeds.
2. **Verified Cold NVMe Eviction:** All low-RAM cold SSD streaming tests invoke `posix_fadvise(DONTNEED)` and confirm `0%` OS page-cache residency via `mincore()` before timing starts.
3. **Real Physical Hardware Only:** All "Measured in Lab" baselines ran on dedicated physical GPUs and physical system memory. Where a tier has not yet been benchmarked on a dedicated physical card, it is explicitly labeled `Architecture Fit` or `Verified Primary Ref`.
4. **Strict Content-Only Accuracy Grading:** HumanEval (164 tasks), AIME 2024 (`avg@3`, `32K` reasoning budget, official per-model sampling), and `64K–256K` random-integer Multi-Hop tests grade only final output content (never scraping partial reasoning traces).
5. **Clear Evidence Tagging:** Every card in the interactive finder explicitly tags `Measured in Lab` vs. `Verified Primary Ref` vs. `Architecture Fit`.

---

## 2. Multi-Stream Scaling (`C=1` → `C=2` → `C=4`) on Real 12 GB & 16 GB GPUs

Measured across `82` real physical GPU concurrent multi-turn runs (`99.5%` individual needle recall `633/636` across `206K–417K` live simultaneous tokens):

| Model & Pack | GPU & RAM | Engine (`KV`) | `C=1` (`tok/s`) | `C=2` Warm Agg (`per-s`) | `C=4` Warm Agg (`per-s`) | `C=4` Scaling | Max Verified Multi Ctx | Disk Spill |
|---|---|---|---:|---:|---:|---:|---|---:|
| **Muse Glimmer 1.5** (`IQ3_XXS`) | RTX 4070 Ti 12 GB · 32 GB RAM | `NInfer` (`sk4v4`) | `42.0` | `81.9` (`42.1`) | **`162.6` (`42.0`)** | **`3.87x`** | `4×32K` (`128K`, `12/12`) | **`0 MB/s`** |
| **Muse Glimmer 1.5** (`IQ3_XXS`) | RTX 5070 12 GB · 32 GB RAM | `NInfer` (`sk4v4`) | `51.4` | `100.1` (`50.5`) | **`165.3` (`42.8`)** | **`3.22x`** | `4×32K` (`128K`, `12/12`) | **`0 MB/s`** |
| **Muse Glimmer 1.5** (`IQ2_XS + DF2`) | RTX 5080 16 GB · 32 GB RAM | `NInfer` (`sk4v4`) | `200.0` | `221.4` (`121.7`) | **`311.1` (`89.9`)** | `1.56x` | `4×64K` (`262K`, `12/12`) | **`0 MB/s`** |
| **Muse Glimmer 1.5** (`STQ-3.00`) | RTX 5080 16 GB · 32 GB RAM | `Basalt` (`int8`) | `68.7` | `122.0` (`64.0`) | **`199.1` (`54.6`)** | `2.90x` | **`4×128K` (`524K`, `12/12`)** | **`0 MB/s`** |
| **Mistral 5 Nano** (`STQ-2.5bit`) | RTX 4070 Ti 12 GB · 32 GB RAM | `NInfer` (`FP8`) | `46.5` | `74.5` (`37.5`) | **`95.3` (`24.1`)** | `2.05x` | **`4×128K` (`524K`, `12/12`)** | `746 MB/s` |
| **Mistral 5 Nano** (`STQ-2.5bit`) | RTX 5080 16 GB · **64 GB RAM** | `NInfer` (`FP8`) | `108.0` | `164.1` (`83.0`) | **`230.5` (`58.7`)** | `2.13x` | **`4×128K` (`524K`, `12/12`)** | **`0 MB/s`** |
| **Mistral 5 Nano** (`MXFP4` lossless) | RTX 5080 16 GB · `--resident-budget-gib 22` | `Basalt` (`FP8`) | `61.8` | `86.3` (`47.4`) | **`100.2` (`32.1`)** | `1.62x` | **`4×128K` (`524K`, `12/12`)** | `1,313 MB/s` |
| **Qwen 4 35B A3B** (`STQ-4.5bit`) | RTX 4070 Ti 12 GB · 32 GB RAM | `NInfer` (`int8`) | `126.4` | `158.2` (`82.9`) | **`163.4` (`42.3`)** | `1.29x` | `4×64K` (`262K`, `12/12`) | `177 MB/s` *(PLE)* |
| **Qwen 4 35B A3B** (`STQ-4.0b`) | **RTX 5070 12 GB · 32 GB RAM** | **`Basalt` (`nvfp4`)** | `253.4` | **`306.1` (`165.1`)** | **`316.0` (`100.0`)** | `1.25x` | `4×64K` (`262K`, `12/12`) | **`22 MB/s`** *(PLE)* |
| **Qwen 4 35B A3B** (`STQ-4.0b`) | RTX 5080 16 GB · 32 GB RAM | `Basalt` (`nvfp4`) | `377.5` | `386.3` (`216.3`) | **`438.9` (`162.1`)** | `1.16x` | `4×64K` (`262K`, `12/12`) | `316 MB/s` *(PLE)* |

---

## 2B. Real Physical 8 GB, 12 GB & 16 GB Single-Stream Benchmarks (`C=1`)

| Physical GPU | Model & Pack | Engine | Prose / Code (`tok/s`) | Deep Ctx (`tok/s`) | Max Ctx & Needles | Key Note |
|---|---|---|---:|---:|---|---|
| **RTX 3070 Ti 8 GB** | **Mistral 5 Nano** (`IQ2_S`, `DMTP5`) | `Strata 0.2.44` | **`66.8` / `50.3`** *(24 GB RAM budget: **`68.0`**)* | `48.4` @ `60K` | `64K` (`4/4` PASS) | `15x–20x` faster than dense 30B on 8 GB |
| **RTX 3070 Ti 8 GB** | **Mistral 5 Nano** (`IQ3_S`, `DMTP5`) | `Strata 0.2.44` | **`45.7` / `39.0`** | `25.9` @ `241K` | **`256K` (`4/4` PASS)** | `10/10` (`100%`) HumanEval parity on 8 GB |
| **RTX 3070 Ti 8 GB** | **Mistral 5 Nano** (`Compact`, `16G` NVMe) | `Strata 0.2.44` | **`31.9` / `32.2`** | `2,379` pp @ `32K` | `64K` (`128K` full RAM) | Verified cold NVMe streaming |
| **RTX 3070 Ti 8 GB** | **Muse Glimmer 1.5** (`IQ2_XS`, 11L CPU) | `Strata 0.2.44` | `4.0` / `2.2` | `10.1` pp @ `2K` | `64K` (`7.27 GiB` VRAM) | Empirical dense 30B 8 GB boundary (use MoE) |
| **RTX 5070 12 GB** | **Muse Glimmer 1.5** (`IQ2_XS + DF2`) | `NInfer` (`sk4v4`) | `58.5` / **`147.1`** | **`100.4`** @ `242K` | **`256K` (`4/4` PASS)** | `162x` prefix cache (`0.32s`); `4.9x–8.7x` vs Strata |
| **RTX 5070 12 GB** | **Muse Glimmer 1.5** (`STQ 3.00`, `spec0`) | `Basalt` (`int8 auto`) | `49.9` / `48.8` | `2,829` pp @ `2K` | **`512K` (`4/4` @ `482K`)** | `99.4%` HE solo `512K` on 12 GB (`11.30 GiB`) |
| **RTX 5070 12 GB** | **Mistral 5 Nano** (`IQ2_S` / `IQ3_S` `16G`) | `Strata 0.2.44` | **`60.8` / `52.4`** (`71.3` @ `2K`) | `49.6` (`16G` NVMe) | `64K` (`4/4` PASS) | `64x` prefix cache (`0.23s`) |
| **RTX 3060 12 GB (64G RAM)** | **Mistral 5 Nano** (`MXFP4` lossless) | `NInfer` (`FP8`) | **`39.3` / `39.3`** (`43.4` @ `2K`) | `35.2` @ `240K` | **`256K` (`4/4` @ `241K`)** | `28.8–30.3 tok/s` straight off cold NVMe |
| **RTX 5080 16 GB (64G RAM)** | **Muse Glimmer 1.5** (`STQ 3.00`, `spec16`) | `Basalt` (`int8 auto`) | **`139.2` / `406.7`** | **`137.3`** @ `482K` | **`512K` (`4/4` PASS)** | `4,084` pp @ `2K`, `84x` cache, `99.4%` HE! |
| **RTX 5080 16 GB (64G RAM)** | **Mistral 5 Nano** (`IQ3_S` / `Compact`) | `Strata 0.2.44` | **`197.5` / `173.2`** (`180.6` `512K`) | `117.2` @ `240K` | `256K–512K` (`4/4` PASS) | `5,619` pp @ `32K`, `77x` cache (`0.165s`) |
| **RTX 5080 16 GB (64G RAM)** | **Mistral 5 Nano** (`MXFP4` lossless) | `NInfer` (`FP8`) | **`102.5` / `98.7`** (`104.4` @ `2K`) | **`69.0`** @ `960K` | **`1M` (`4/4` @ `965K`)** | `53.9` code / `6,197` pp even on cold NVMe |

---

## 3. The Single-Slot KV Eviction Trap (`Ember v2.2.0` vs. Multi-Slot Engines)

Measured on native Linux 16 GB Blackwell (`RTX 5070 Ti` & `RTX 5080`), Turn-2 warm `32K` multi-turn sessions:

| Engine & Pack | Mode | Warm TTFT | Total Wall Time | Warm Agg Decode | Prefix Cache Outcome |
|---|---|---:|---:|---:|---|
| **`Ember v2.2.0` (`4.06 bpw` + DF2)** | `C=1 × 256K` | **`0.28s`** | `2.21s` | `132.7 tok/s` | **`36.6x` HIT** (`186.4 tok/s` @ `219K`!) |
| `Ember v2.2.0` (`4.06 bpw` + DF2) | `C=4 × 256K` | **`28.60s`** | **`48.77s`** | `26.6 tok/s` | **`0.96x` (100% EVICTED every turn)** |
| **`Basalt STQ-3.00` (`int8`)** | `C=4 × 128K` | **`0.46s`** | `6.40s` | `199.1 tok/s` | **`46.4x` HIT** (`12/12` needles) |
| **`NInfer IQ2_XS + DF2` (`sk4v4`)** | `C=4 × 64K` | **`0.30s`** | **`4.30s`** | **`311.1 tok/s`** | **`124.8x` HIT** (`12/12` needles) |

---

## 4. Clean-Room Accuracy Ladder

| Model | Quant Pack | Size | HumanEval (164) | AIME 2024 (`32K`) | Multi-Hop (`64K–256K`) | Practical Takeaway |
|---|---|---:|---:|---:|---:|---|
| **Muse Glimmer 1.5** | `Basalt STQ 3.00-Attn3.50` | `9.75 GiB` GPU | **`99.4%`** (`163/164`) | **`93.3%`** (`28/30`) | **`9/9`** | Track A winner; beats official Meta QAT |
| **Muse Glimmer 1.5** | `GSQ-RCO IQ3_XXS` (`int8`/`sk4v4`) | `9.24 GiB` GPU | **`98.2%`** (`161/164`) | **`93.3%`** (`28/30`) | **`9/9` + `6/6` `sk4v4`** | `99.7%` BF16 recovery; `sk4v4` 100% lossless on multi-hop |
| **Muse Glimmer 1.5** | `GSQ-RCO IQ2_XS` | `7.72 GiB` GPU | **`97.6%`** (`160/164`) | `97.5%` AIME 25 *(ref)* | **`9/9`** | Fits 10 GB solo & 12 GB + DFlash-2 |
| **Mistral 5 Nano** | `Basalt MXFP4` (lossless) | `55.2 GiB` | **`97.6%`** (`160/164`) | **`97.8%`** (`88/90`) | `100%` @ `965K` | Bit-exact baseline (`KL 0.0000`) |
| **Mistral 5 Nano** | `Strata Ultra` / `Compact` | `47.2 / 35.5 GiB` | `97.0–98.2%` | `97.8–98.9%` | `8/9`–`9/9` | Matches lossless on coding, math, and retrieval |
| **Mistral 5 Nano** | `GSQ-RCO IQ2_S` (`2.75 bpw`) | `31.7 GiB` | `96.3%` (`158/164`) | **`98.9%`** (`89/90`) | **`9/9`** | **SWE floor** (do not drop to `IQ2_XXS`, `-13.3 pts` DeepSWE!) |
| **Qwen 4 35B A3B** | `UD-Q4_K_M` / `Balanced v3` | `23.7–24.9 GB` | `94.5–95.1%` | `93.3–94.4%` | **`6/6`** | Matches `112.8 GB` BF16 at `1.7x–4x` speed |
| **Qwen 4 35B A3B** | `Strata Compact v3` *(vs v2)* | `15.26 GB` | `93.3%` (`153/164`) | `83.3%` *(v2: `38.9%`!)* | `5/6` (`3/3` @ `126K`) | Always verify `v3`; unlocks `97 tok/s` on 8 GB RTX 3070 |

---

## 5. Local vs. Cloud Break-Even Summary (Germany, €0.35/kWh, 8 h/day)

- **Existing 8–16 GB gaming GPU:** €0 new Capex. Running the right engine (`Strata` / `NInfer` / `Basalt`) gives `60–350 tok/s` today.
- **Used 24 GB GPU (`RTX 3090` ~€1,500 / `4090` ~€2,800) or Mac mini M4 Pro 48 GB (~€1,919):** Breaks even vs. 8 h/day hourly Secure Cloud in **~1.7 to 2.2 work-years** (`1.0 to 1.3` calendar years if used daily).
- **New 32 GB (`PRO 4500` ~€4,925+) or 96 GB (`PRO 6000` ~€15,669+):** Takes **3.7 to 4.5+ work-years** to beat hourly cloud. Rent on-demand for bursts unless you have strict continuous data-sovereignty or team utilization needs.

---

> **Get future benchmark releases free:** [Nando on AI (EN)](https://nandoonai.substack.com/subscribe) · [Nando on KI (DE)](https://nandoonki.substack.com/subscribe)
