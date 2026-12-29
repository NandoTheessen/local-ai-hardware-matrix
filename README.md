<p align="left">
  <img src="./public/brand/lockup-ai-light.svg" alt="Nando on AI · Private AI" height="52" />
</p>

# Local AI Hardware Matrix

**What is the best inference engine & model combination for your hardware?**

**[Launch the Interactive Hardware Finder (EN / DE)](https://nandotheessen.github.io/local-ai-hardware-matrix/)** · **[Deutsche Version lesen (`README.de.md`)](./README.de.md)** · **[Copy-Paste Cheatsheet (EN)](./docs/CHEATSHEET-EN.md)** · **[Spickzettel (DE)](./docs/CHEATSHEET-DE.md)**

---

> **Free Weekly Private AI Newsletter (EN & DE):**
> Models and inference engines shift every few weeks. Every week I measure what actually holds up on real consumer and workstation hardware (no hype, full logs, copy-paste commands):
> - **English:** Subscribe free to [**Nando on AI**](https://nandoonai.substack.com/subscribe) (`nandoonai.substack.com`)
> - **Deutsch:** Kostenlos abonnieren bei [**Nando on KI**](https://nandoonki.substack.com/subscribe) (`nandoonki.substack.com`)

---

## Why This Repo Exists

Most local-AI advice is either outdated ("just run Ollama") or assumes a $10,000 workstation. Meanwhile, on the exact same GPU, picking the wrong engine can slow you down by **4x to 11x**, and picking a single-slot engine for parallel coding agents can freeze every turn for **28+ seconds**.

This free public resource answers the practical question people actually ask:

1. **Start with the hardware you already own:** starting from **8 GB GPU VRAM**, **16 GB System RAM**, and **32 GB Apple Silicon Macs**, scaling up to **96 GB workstations** and **256 GB Mac Studios**.
2. **Pick Single-Thread (`C=1`) vs. Parallel Agents (`C=2 to 4`):** single chat sessions, coding agents with side calls (`Pi`, `Oh My Pi`, `OpenCode`), and always-on multi-stream agents (`Hermes Agent`, `OpenClaw` in `OpenShell`, `Paperclip`).
3. **Get exact copy-paste commands and trap warnings:** backed by **180+ measured lab runs** across physical `RTX 3060 12G`, `3070`, `3070 Ti 8G`, `3080 10G`, `3080 Ti`, `4070 Ti`, `5070` (Gen3/Gen4/Gen5), `5070 Ti`, `5080`, `2000 Ada`, `A4000`, `3090`, `4090`, `PRO 4500`, `PRO 6000`, `L40S`, and `Mac mini M4 Pro 48 GB` (raw data in [`NandoTheessen/local-ai-benchmarks`](https://github.com/NandoTheessen/local-ai-benchmarks)), plus clearly tagged primary-source references for non-NVIDIA and higher-RAM Mac tiers.

---

## Quick-Reference Decision Matrix

Click any tier in the [**Interactive Hardware Finder**](https://nandotheessen.github.io/local-ai-hardware-matrix/) to toggle your GPU generation, RAM, PCIe Gen3 vs. Gen4/5, and workload goal (`Coding`, `Personal Agent & Docs`, `Fast Subagents`, `Vision / GUI`).

### Discrete NVIDIA GPUs (Starting at 8 GB VRAM & 16 GB RAM)

| Hardware Tier | Best Single-Thread (`C=1`) | `C=1` Speed & Context | Best Multi-Agent (`C=2 to 4`) | `C=2 to 4` Speed & Context | Evidence |
|---|---|---|---|---|---|
| **8 GB VRAM + 16 GB RAM** *(RTX 3070 / 3070 Ti / 4060 / 5060)* | **Qwen 4** (`97.1`) · **Mistral 5 Compact** (`32.2` cold NVMe) | `97.1` Qwen · `32.2` Mistral *(physical 3070 / 3070 Ti)* | **Qwen 4 35B A3B** (`llama.cpp` / `NInfer`, max `C=2`) | `~25–45 tok/s` agg · `2×32K` | Measured (`C=1`) |
| **8 GB VRAM + 32 GB RAM** *(RTX 3070 / 3070 Ti / 4060 / 5060)* | **Mistral 5 Nano** (`Strata 0.2.44 IQ2_S` / `IQ3_S`) | **`66.8–68.0 tok/s`** (`64K`) · **`256K`** (`IQ3_S`, `10/10` HE) | **Qwen 4 35B A3B** (`NInfer STQ-4.5b`, max `C=2`) | `~55–85 tok/s` agg · `2×32K` | Measured (`C=1`) |
| **10 GB VRAM + 16–32 GB RAM** *(RTX 3080 10G)* | **Muse Glimmer 1.5** (`NInfer IQ2_XS`, `sk4v4`) | `70.4 → 54.5 tok/s` · `128K` *(physical RTX 3080)* | **Muse Glimmer 1.5** (`NInfer IQ2_XS`, `2×64K`) | `~95–120 tok/s` agg · `2×64K` | Measured |
| **12 GB VRAM + 32 GB RAM** *(RTX 3060 12G / 3080 Ti / 4070 Ti / 5070)* | **Glimmer 1.5** (`NInfer DF2` `147–153`, `100` @ `242K`) · **Basalt `512K`** | `147–153 tok/s` code · `256K–512K` (`0 MB/s` disk) | **Qwen 4:** `Basalt 5070` (**`316`**!) · **Glimmer:** `NInfer` (`165`) · **Mistral:** `NInfer` (`95`) | **Qwen 4:** **`316`** (`100`/s) · **Glimmer:** `121–165` · **Mistral:** `90–95` | Measured |
| **12 GB VRAM + 64 GB RAM** *(RTX 3060 / 3080 Ti / 4070 Ti / 5070)* | **Mistral 5 Nano** (`NInfer MXFP4` lossless on `3060`) / **Glimmer** | `43.4 → 35.2` lossless `256K` (`3060`) to `153 tok/s` | **Mistral 5 Nano** (`NInfer STQ-2.5bit`) / **Qwen 4** (`316`) | `~140–316 tok/s` agg (`0` disk spill!) · `4×128K` (`524K`) | Measured |
| **16 GB Blackwell + 32–64 GB RAM** *(RTX 5060 Ti 16G / 5070 Ti / 5080)* | **Glimmer** (`Basalt STQ-3.00` **`406.7`**!) · **Mistral** (`Strata 198` / `NInfer 1M`) | **`406.7 tok/s`** code (`137` @ `482K`) · **`1M` lossless** (`104 → 69`) | **Speed:** Glimmer `NInfer DF2` (`311`) · **524K:** `Basalt` (`199`) · **Subagents:** Qwen 4 (`439`) | **`311–439 tok/s` agg** (`90–162`/s) · `4×64K–4×128K` | Measured |
| **24 GB Enthusiast** *(RTX 3090 / 4090 / PRO 4000)* | **3090:** Glimmer `Strata IQ3_XXS` (`279 tok/s`) · **4090:** Mistral `Basalt-40 MXFP4` (`221 tok/s`, `1M`) | `221–279 tok/s` · `512K–1M` | **Glimmer / Mistral 5** (`NInfer` / `Basalt-40`) | `200–320 tok/s` agg · `4×128K–1M` | Measured |
| **32 GB Blackwell** *(RTX 5090 / PRO 4500)* | **Mistral 5** (`Basalt MXFP4`, `495 tok/s`, `17.2K` pp) · **Glimmer** (`Basalt STQ-3.00`, `347 tok/s`) | `347–495 tok/s` · `1M` (`4/4` @ `965K`) | **Glimmer STQ-3.00 / Mistral MXFP4** (`Basalt`) | `350–500+ tok/s` agg · `4×256K` (`1M`) | Measured |
| **48–96 GB Workstation** *(RTX PRO 6000 / 2× 3090)* | **All-VRAM MXFP4 / MXFP8** (`Basalt` / `vLLM`) | `333–500+ tok/s` · `1M` all-VRAM | **Co-resident multi-model serving** (`vLLM` / `SGLang`) | `8–64+` concurrent streams | Measured |

### Apple Silicon Macs & Non-NVIDIA Workstations (Starting at 32 GB Mac RAM)

| Hardware Tier | Best Single-Thread (`C=1`) | `C=1` Speed & Context | Best Multi-Agent (`C=2 to 4`) | Reality Check | Evidence |
|---|---|---|---|---|---|
| **32 GB Mac** *(M-Pro / Max)* | **Muse Glimmer 1.5** (`mlx-lm` 4-bit / `IQ3_XXS`) | `~25–45 tok/s` · `64K–128K` (`0` swap) | **Muse Glimmer 1.5** (`llama-server --parallel 2`) | macOS leaves ~22–24 GB usable; skip 35 GB+ Qwen 4 / Mistral 5 to stay swap-free. | Verified Ref |
| **48 GB Mac** *(M4/M5 Pro)* | **Qwen 4 35B A3B** (`llama.cpp` `UD-Q4_K_M`, lazy PLE) | **`66.6 tok/s` code** (`MTP 3`) · `131K–256K` (`0.00 GB` swap!) | **Qwen 4 / Glimmer 1.5** (`--parallel 2 --cache-ram 4096`) | Measured at ~40–65 W wall power; `--cache-ram 4096` cuts 100K chat switch from `3m 39s` to `0.53s` (`414x`!). | Measured |
| **64 GB Mac** *(Pro / Max)* | **Glimmer 1.5 Q5_K_M** / **Mistral 5 IQ3_S** (`mlx-lm` / `Strata`) | `~45–85 tok/s` · `256K–512K` | **Glimmer / Qwen 4** (`--parallel 4 --cache-ram 8192`) | Clean zero-swap fit for both 95B Mistral 5 Nano and near-BF16 dense 30B. | Verified Ref |
| **128–256 GB Mac Studio** *(Max / Ultra)* | **DeepSeek V4 Flash 284B** (`DwarfStar ds4`) | `26–40+ tok/s` (`76%` SWE ref) | **Mistral 5 MXFP4 + Glimmer Q8_0** co-resident | Keep two models loaded simultaneously for instant Hermes / Oh My Pi routing. | Verified Ref |
| **32 GB AMD R9700 / Arc B70 & 128 GB Strix Halo** | **R9700/B70:** Glimmer (`Strata`, `94–133 tok/s`) · **Halo:** Mistral 5 (`Colibrì O_DIRECT`) | `94–133` (`32G`) · `35–60` (`Halo`) | `llama.cpp` Vulkan/ROCm or `Colibrì` (`COLI_PARK=1`) | `O_DIRECT` gives `+65%` on Strix Halo; Radiance holds `2.1M` KV on R9700. | Verified Ref |

---

## The 4 Non-Obvious Rules for Local Agents (Single vs. Multi)

1. **Never pick an agent engine off `C=1` benchmarks (`Ember v2.2.0` 11.3x Trap):**
   Modern agents generate concurrent or interleaved calls even for one human (`Hermes` title/memory calls + subagents, `Oh My Pi` `/advisor`, `OpenClaw` automations, `Paperclip` heartbeats). On our 16 GB `RTX 5070 Ti`, `Ember v2.2.0` ran `208–257 tok/s` at `C=1` then collapsed to **`28.6s` TTFT / `48.8s` wall (`0.96x` cache = 100% wipe every turn)** at `C=4`, vs. **`0.30s` TTFT / `4.3s` wall** on `NInfer`. Similarly, `Strata v0.2.44` hardcodes `PARALLEL_MAX=1` on Mistral 5 Nano.
2. **Dense 30B beats offloaded MoE under `C=4` subagent fan-out on 12 GB GPUs:**
   Because **Muse Glimmer 1.5 30B** stays 100% in VRAM (`0 MB/s` disk), batching 4 agents reads the weights once across all 4 streams: **`42.0 → 162.6 tok/s` (`3.87x` scaling)** on a physical 12 GB `RTX 4070 Ti`.
3. **Cut `HarnessTax` (`2.1x–5.1x`) before buying a bigger GPU:**
   Pairing a lean harness (`Pi` `<1K` prompt or `Oh My Pi` Hashline `-61%` retry tokens) with a token-lean model (`Muse Glimmer 1.5` uses `66.2K` tok/task vs. `Qwen 4`'s `205.1K`) slashes total local compute per solved task by **5x to 10x**. Always isolate bash-enabled agents inside **Gondolin** (Pi micro-VM), **Docker Sandboxes**, or **CNCF OpenShell / NemoClaw**.
4. **Upgrade Priority Order: Engine (`$0`) > System RAM > PCIe > GPU:**
   - Moving from `32 GB` to `64 GB` RAM eliminates NVMe spill on Mistral 5 Nano completely (`95.3 tok/s` on physical 12 GB + 32 GB RAM vs. `230.5 tok/s` agg at `0 MB/s` disk on physical 16 GB RTX 5080 + 64 GB RAM).
   - PCIe Gen3 x16 + slow RAM slowed Mistral 5 Nano by **`1.46x–1.78x`** vs. Gen5 x16 even with a faster NVMe. On older Gen3 boards, pick VRAM-resident dense **Muse Glimmer 1.5**.

---

## Repository Contents

- **Interactive Web App (`src/`):** Bilingual (EN / DE) static React + TypeScript app styled in the Monolith Cap Swiss Grid design system. Works on both **Cloudflare Pages** and **GitHub Pages** with zero backend.
- **[`data/matrix.json`](./data/matrix.json):** Machine-readable dataset of all hardware tiers, measured multi-stream scaling, quality ladder, and canonical launch recipes.
- **[`docs/CHEATSHEET-EN.md`](./docs/CHEATSHEET-EN.md) & [`docs/CHEATSHEET-DE.md`](./docs/CHEATSHEET-DE.md):** Copy-paste command cheatsheets for every hardware tier.
- **[`docs/BENCHMARKS.md`](./docs/BENCHMARKS.md):** Full measured tables, accuracy ladder (`HumanEval`, `AIME 2024`, `256K–965K` multi-hop/needles), and methodology.
- **[`DEPLOY_CLOUDFLARE.md`](./DEPLOY_CLOUDFLARE.md):** 30-second guide to host your own copy on Cloudflare Pages (`wrangler.jsonc` & `_headers` included).
- **[`CONTRIBUTING.md`](./CONTRIBUTING.md):** Submit reproducible measurements for additional GPUs, Macs, or engines via PR.

## Local Development

```bash
bun install
bun run dev          # Local interactive preview
bun run test         # Validates all 2,100+ hardware x workload combinations
bun run build        # Builds static dist/ for Cloudflare Pages or GitHub Pages
bun run export-data  # Regenerates data/matrix.json from src/data
```

---

## Stay Updated (Free EN & DE Newsletters)

If this matrix saved you hours of trial and error or stopped you from buying the wrong hardware, subscribe for free:

- **English (`Nando on AI`):** [https://nandoonai.substack.com/subscribe](https://nandoonai.substack.com/subscribe)
- **Deutsch (`Nando on KI`):** [https://nandoonki.substack.com/subscribe](https://nandoonki.substack.com/subscribe)
- **X:** [@goonishx](https://x.com/goonishx) · **YouTube (DE):** [@nandotheessen](https://www.youtube.com/@nandotheessen)

*For teams & production local AI: [https://devwire.technology](https://devwire.technology)*
