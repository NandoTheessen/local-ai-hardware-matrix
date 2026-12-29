# Local AI Copy-Paste Launch Cheatsheet (EN)

**Interactive Picker:** [Launch Local AI Hardware Matrix](https://nandotheessen.github.io/local-ai-hardware-matrix/) · **German Edition:** [`CHEATSHEET-DE.md`](./CHEATSHEET-DE.md)

> **Want next week's measured recipes in your inbox?** Subscribe free to [**Nando on AI**](https://nandoonai.substack.com/subscribe) (EN) or [**Nando on KI**](https://nandoonki.substack.com/subscribe) (DE).

---

## 0. Quick Engine Install (Pick the One for Your Hardware)

```bash
# NInfer-all (Blackwell sm_120, CUDA 13.4):
mkdir -p ~/ninfer ~/.local/bin
curl -fsSL "https://github.com/iamwavecut/ninfer-all/releases/download/2026-12-28.3/ninfer-linux-x64-cuda13.4-sm75-80-86-89-120a-2ae49c7760df.tar.zst.001" | zstd -dc | tar -x -C ~/ninfer
find ~/ninfer -maxdepth 4 -type f -name "ninfer-serve" -perm -111 -exec ln -sf {} ~/.local/bin/ \;

# NInfer-all (Ampere / Ada sm_86 / sm_89, CUDA 12.9):
mkdir -p ~/ninfer ~/.local/bin
curl -fsSL "https://github.com/iamwavecut/ninfer-all/releases/download/2026-12-28.3/ninfer-linux-x64-cuda12.9-sm60-61-70-75-80-86-89-2ae49c7760df.tar.zst.001" | zstd -dc | tar -x -C ~/ninfer
find ~/ninfer -maxdepth 4 -type f -name "ninfer-serve" -perm -111 -exec ln -sf {} ~/.local/bin/ \;

# Basalt (Blackwell sm_120) or Basalt-RTX40 (Ada sm_89):
mkdir -p ~/basalt ~/.local/bin
curl -fsSL "https://github.com/jesdga95/basalt/releases/download/v0.11.0/basalt-v0.11.0-linux-x64.tar.gz" | tar -xz -C ~/basalt
find ~/basalt -maxdepth 4 -type f -name "basalt" -perm -111 -exec ln -sf {} ~/.local/bin/basalt \;

# Strata CLI (macOS / Linux):
curl -fsSL https://github.com/Niko1221/Strata/releases/latest/download/install.sh | sh

# llama.cpp & mlx-lm (Apple Silicon):
brew install llama.cpp
python3 -m pip install -U mlx-lm

export PATH="$HOME/.strata/bin:$HOME/.local/bin:$PATH"
```

---

## 1. 8 GB VRAM (`RTX 3070` / `3070 Ti` / `4060` / `5060`)

### 8 GB VRAM + 16 GB System RAM (Fastest Coding Burst, `C=1`: `97.1 tok/s`)
```bash
strata launch --family qwen4 --model Compact-v3 --context 32k --mtp on
```

### 8 GB VRAM + 16 GB System RAM + Cold NVMe (Mistral 5 Nano, `C=1`: `31.9–32.2 tok/s` measured!)
```bash
STRATA_ENGINE_STALL_S=0 strata launch --family nemochonk --model Compact --context 64k --ram-budget-gib 12
```

### 8 GB VRAM + 24–32 GB System RAM (Best Intelligence on 8 GB, `C=1`: `66.8–68.0 tok/s` measured!)
```bash
STRATA_ENGINE_STALL_S=0 strata launch --family nemochonk --model GSQ-RCO-IQ2_S --context 64k --mtp on
```
*(Need `256K` context on 8 GB + 32 GB+ RAM? Swap to `--model GSQ-RCO-IQ3_S --context 256k`: measured `45.7` prose, `39.0` code, `4/4` @ `241K`, `10/10` HE parity on RTX 3070 Ti.)*

### 8 GB VRAM Vision-Capable Dense 30B (`Muse Glimmer 1.5`: `2.2–4.0 tok/s` CPU-FFN bound)
```bash
strata launch --family glimmer --model GSQ-RCO-IQ2_XS --context 64k --kv q8_0 --draft off --vision on
```
*(Dense 30B spills 11 FFN layers to CPU on 8 GB; use sparse MoE Qwen 4 / Mistral 5 Nano for 15x–20x higher speed on 8 GB, or jump to 10 GB VRAM for `70.4 tok/s` Glimmer 1.5.)*

---

## 2. 10 GB VRAM (`RTX 3080 10G`)

### Dense 30B Daily Driver (`128K`, `70.4 → 54.5 tok/s`, `0 MB/s` disk, `16 GB` RAM enough)
```bash
HF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-NInfer-all \
  Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer --local-dir ~/models

ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer \
  --host 127.0.0.1 --port 8080 --no-webui \
  --max-context 131072 --max-concurrency 1 --kv-dtype sk4v4 \
  --embedding-residency host --spec none
```

### Bit-Exact Lossless 95B (`8.5 GiB` floor cleared, `48.4 tok/s` @ `128K`, needs `64 GB` RAM)
```bash
HF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/NemoChonk-Nano-95B-A7B-Preview-MXFP4-NInfer-all \
  NemoChonk-Nano-95B-A7B-Preview-MXFP4-ninferall-v4.ninfer --local-dir ~/models

ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-Preview-MXFP4-ninferall-v4.ninfer \
  --host 127.0.0.1 --port 8080 --max-context 131072 --max-concurrency 1 --kv-dtype fp8
```

---

## 3. 12 GB VRAM + 32 GB System RAM (`RTX 3060 12G` / `3080 Ti` / `4070 Ti` / `5070`)

### Parallel Coding Agents `C=4` (`Muse Glimmer 1.5`, `4×32K`, `121–165 tok/s` agg, `0 MB/s` disk!)
```bash
HF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS-NInfer-all \
  Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS-ninferall-v4.ninfer --local-dir ~/models

ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS-ninferall-v4.ninfer \
  --host 127.0.0.1 --port 8080 --no-webui \
  --max-context 32768 --max-concurrency 4 --kv-dtype sk4v4 \
  --embedding-residency host --host-cache-mib 4096 --spec none
```

### Fastest `C=2` Agent + `/advisor` (`Muse Glimmer 1.5`, `2×64K`, `122–149 tok/s` agg, `0.3s` TTFT)
```bash
ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer \
  --host 127.0.0.1 --port 8080 --no-webui \
  --max-context 65536 --max-concurrency 2 --kv-dtype sk4v4 \
  --embedding-residency host --host-cache-mib 4096 --spec dflash2
```

### Always-On Personal Agent `C=4` (`Mistral 5 Nano`, `4×128K = 524K`, `89–95 tok/s` agg on 32 GB RAM)
```bash
HF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-NInfer-all \
  NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-ninferall-v4.ninfer --local-dir ~/models

ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-ninferall-v4.ninfer \
  --host 127.0.0.1 --port 8080 --no-webui \
  --max-context 131072 --max-concurrency 4 --kv-dtype fp8 \
  --expert-residency host --expert-host-mib 20480 --expert-locked-mib 0 --host-cache-mib 1536
```
*(Have `64 GB` RAM? Raise `--expert-host-mib 40960` for `0 MB/s` disk spill!)*

### Fast Subagent / Heartbeat Pool `C=4` (`Qwen 4 35B A3B`, `4×64K`, `0` expert spill)
```bash
# Universal (Ampere / Ada / Blackwell: 122 to 163 tok/s agg):
ninfer-serve ~/models/Qwen4-35B-A3B-OrbitQuant-STQ-4.5bit-ninferall-v4.ninfer \
  --ngram-table ~/models/Qwen4-35B-A3B-ngram-table-IQ4_NL-ninfer-v3.ninfer --ngram-residency disk \
  --host 127.0.0.1 --port 8080 --no-webui \
  --max-context 65536 --max-concurrency 4 --kv-dtype int8 \
  --expert-residency host --expert-host-mib 19456 --expert-locked-mib 0 --host-cache-mib 2048

# Blackwell RTX 5070 (316 tok/s agg / 100/stream!) & RTX 5080 (439 tok/s agg / 162/stream!):
basalt serve ~/models/Qwen4-35B-A3B-STQ-4.000bpw-24GB.basalt \
  --host 127.0.0.1 --port 8080 --max-context 65536 --max-running 4 \
  --kv nvfp4 --resident-budget-gib 20
```

---

## 4. 16 GB Blackwell (`RTX 5060 Ti 16G` / `5070 Ti` / `5080`)

### `C=1` Coding & Vision King (`406.7 tok/s` code, `137.3` @ `482K`, `512K`, `99.4%` HumanEval!)
```bash
basalt serve ~/models/Muse-Glimmer-1.5-30B-STQ-3.00bpw-Attn3.50.basalt \
  --host 127.0.0.1 --port 8080 --kv int8 --kv-resident auto --spec 16 --max-context 524288
```

### `C=1` Mistral 5 Nano `1M` Lossless (`104 → 69 tok/s`, `4/4` @ `965K`) or `Strata IQ3_S` (`197.5 tok/s`!)
```bash
# Lossless MXFP4 1M context (RTX 5080 + 64 GB RAM):
ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-Preview-MXFP4-ninferall-v4.ninfer \
  --host 127.0.0.1 --port 8080 --no-webui --max-context 1048576 --max-concurrency 1 --kv-dtype fp8

# Fastest solo C=1 burst (197.5 tok/s prose / 173.2 code, 256K):
STRATA_ENGINE_STALL_S=0 strata launch --family nemochonk --model GSQ-RCO-IQ3_S --context 256k --mtp on
```

### `C=4` Fastest Multi-Agent Coding (`311.1 tok/s` agg / `89.9`/stream, `0.30s` TTFT!)
```bash
ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer \
  --host 127.0.0.1 --port 8080 --no-webui \
  --max-context 65536 --max-concurrency 4 --kv-dtype sk4v4 --embedding-residency host --spec dflash2
```

### `C=4` Max Quality + `524K` Dense Multi-Agent (`199.1 tok/s` agg, `99.4%` HE)
```bash
basalt serve ~/models/Muse-Glimmer-1.5-30B-STQ-3.00bpw-Attn3.50.basalt \
  --host 127.0.0.1 --port 8080 --max-context 131072 --max-running 4 \
  --kv int8 --kv-resident auto --spec 0
```

### `C=4` Lossless `MXFP4` Mistral 5 Nano on `32 GB` RAM + Gen4/5 NVMe (`100.2 tok/s` agg)
```bash
basalt serve ~/models/Mistral-5-Nano-Preview-MXFP4.basalt \
  --host 127.0.0.1 --port 8080 --max-context 131072 --max-running 4 \
  --kv fp8 --resident-budget-gib 22
```

---

## 5. 24 GB & 32 GB GPUs (`RTX 3090` / `4090` / `5090` / `PRO 4500`)

### RTX 3090 24 GB (`C=1` Coding King: `278.8 tok/s` code, `77.6 tok/s` @ `483K`)
```bash
strata launch --family glimmer --model GSQ-RCO-IQ3_XXS --context 512k --kv q8_0 --draft on --vision off
```

### RTX 4090 24 GB (`C=1` Lossless `MXFP4` 1M Ctx: `220.5 tok/s` prose, `103.3` @ `965K`)
```bash
basalt serve ~/models/Mistral-5-Nano-Preview-MXFP4.basalt --kv fp8 --spec 8 --max-context 1048576
```

### RTX 5090 / PRO 4500 32 GB (`1M` Context Champions)
```bash
# Muse Glimmer 1.5 (347 tok/s code, 112 tok/s @ 965K, 99.4% HE):
basalt serve ~/models/Muse-Glimmer-1.5-30B-STQ-3.00bpw-Attn3.50.basalt --kv int8 --spec 16 --max-context 1048576

# Mistral 5 Nano Lossless (495 tok/s prose, 17.2K tok/s prefill, 1M ctx):
basalt serve ~/models/Mistral-5-Nano-Preview-MXFP4.basalt --kv fp8 --spec 8 --max-context 1048576
```

---

## 6. Apple Silicon Macs (`32 GB` to `128 GB+`)

### 32 GB Mac (`Zero Swap`, Dense 30B)
```bash
# MLX native speed:
mlx_lm.server --model mlx-community/Muse-Glimmer-1.5-30B-4bit --host 127.0.0.1 --port 8080

# Or llama.cpp with 2-slot agent prefix protection:
llama-server -m ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS.gguf \
  -ngl 99 -fa on -ctk q8_0 -ctv q8_0 --ctx-size 65536 --parallel 2 --cache-ram 4096 --port 8080
```

### 48 GB Mac (`M4 Pro` Measured: `66.6 tok/s` code, `0.00 GB` swap, `0.53s` 100K switch!)
```bash
llama-server -m ~/models/Qwen4-35B-A3B-UD-Q4_K_M-00001-of-00002.gguf \
  --load-mode mmap --lazy-mode on -ot per_layer_token_embd=CPU -ngl 99 \
  -ub 1024 --ctx-size 131072 --parallel 1 --cache-ram 4096 \
  --spec-type draft-mtp --spec-draft-n-max 3 \
  --host 127.0.0.1 --port 8080
```
*(Drop `--spec-type` flags for pure prose writing where MTP slows decode by `-15%`.)*

### 128 GB Mac Studio / M-Max (`DeepSeek V4 Flash 284B` @ `26–40 tok/s`)
```bash
ds4-server --model ~/models/DeepSeek-V4-Flash-Q2-imatrix --port 8080
```

---

> **Subscribe free for weekly tested local AI setups:** [Nando on AI (EN)](https://nandoonai.substack.com/subscribe) · [Nando on KI (DE)](https://nandoonki.substack.com/subscribe)
>
> *For teams & production local AI: [https://devwire.technology](https://devwire.technology)*
