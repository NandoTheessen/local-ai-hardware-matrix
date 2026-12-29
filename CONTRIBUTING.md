# Contributing Measured Hardware Benchmarks

Help make this the most honest, practical local AI hardware matrix on the internet!

Because models and inference engines change fast, community pull requests with **real, reproducible measurements** on additional hardware (especially Apple Silicon `M3/M4/M5` tiers, `RTX 5060 / 5060 Ti 16G / 5070 Ti`, `AMD R9700 / RX 9070 XT / Strix Halo`, `Intel Arc Pro B70`, and multi-GPU rigs) are very welcome.

## What Makes a Good PR

1. **Report real hardware details:**
   - Exact GPU / Apple Silicon chip & VRAM / Unified Memory
   - System RAM size & approximate memory bandwidth (or DDR4/DDR5 spec)
   - PCIe link generation (`Gen3 / Gen4 / Gen5`) and NVMe speed if offloading
2. **State exact engine, version, model, quant, KV type, and flags:**
   - Paste the exact command you ran so anyone can reproduce it.
3. **Separate `C=1` (Single-Thread) from `C=2 to 4` (Multi-Agent):**
   - For multi-stream claims, verify Turn-2 prefix-cache TTFT so single-slot eviction engines do not sneak into multi-agent recommendations.
4. **Keep bilingual copy (`en` + `de`) clean:**
   - Edit `src/data/recommendations.ts` or `src/data/benchmarkData.ts`.
   - Run the verification suite before opening your PR:

```bash
bun install
bun run test
bun run build
bun run export-data
```

Thank you for helping people run Private AI on hardware they actually own!
