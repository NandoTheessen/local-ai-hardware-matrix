<p align="left">
  <img src="./public/brand/lockup-ki-light.svg" alt="Nando on KI · Private AI" height="52" />
</p>

# Local AI Hardware Matrix (Deutsch)

**Welche Engine und welches Modell passen am besten zu deiner Hardware?**

**[Interaktiven Hardware-Finder öffnen (DE)](https://nandotheessen.github.io/local-ai-hardware-matrix/?lang=de)** · **[English README (`README.md`)](./README.md)** · **[Copy-Paste-Spickzettel (DE)](./docs/CHEATSHEET-DE.md)** · **[Alle Messdaten](./docs/BENCHMARKS.md)**

---

> **Kostenloser wöchentlicher Private-AI-Newsletter (DE & EN):**
> Auf Modell- und Engine-Seite überschlägt sich gerade alles. Ich messe jede Woche auf Gaming-GPUs, Macs und Workstations nach, was im Alltag wirklich hält, ohne Hype und mit fertigen Commands zum Kopieren:
> - **Deutsch:** Kostenlos abonnieren bei [**Nando on KI**](https://nandoonki.substack.com/subscribe) (`nandoonki.substack.com`)
> - **English:** Free English edition at [**Nando on AI**](https://nandoonai.substack.com/subscribe) (`nandoonai.substack.com`)

---

## Wofür dieses Repo gedacht ist

Fast alle Tipps zu lokaler KI sind entweder veraltet („installier einfach Ollama“) oder gehen von einer 10.000-€-Workstation aus. Dabei kostet dich die falsche Engine auf exakt derselben Grafikkarte schnell **Faktor 4 bis 11 beim Tempo**. Und eine Single-Slot-Engine für parallele Coding-Agenten bremst jede Antwort auf **über 28 Sekunden Wartezeit** aus.

Diese kostenlose Übersicht beantwortet genau die Frage, die am Anfang jedes lokalen Setups steht:

1. **Starte mit der Hardware, die du schon hast:** ab **8 GB GPU-VRAM**, **16 GB System-RAM** und **32 GB Apple Silicon Mac**, hoch bis zu **96-GB-Workstations** und **256-GB-Mac-Studios**.
2. **Trenne sauber zwischen Single-Thread (`C=1`) und parallelen Agenten (`C=2 bis 4`):** Einzel-Chat, Coding-Agent mit Nebenanfragen (`Pi`, `Oh My Pi`, `OpenCode`) und Always-on-Agenten (`Hermes Agent`, `OpenClaw` in `OpenShell`, `Paperclip`).
3. **Fertige Befehle und ehrliche Fallen-Checks:** gestützt auf **über 180 eigene Messläufe** auf physischen Maschinen (`RTX 3060 12G`, `3070`, `3070 Ti 8G`, `3080 10G`, `3080 Ti`, `4070 Ti`, `5070` Gen3/Gen4/Gen5, `5070 Ti`, `5080`, `2000 Ada`, `A4000`, `3090`, `4090`, `PRO 4500`, `PRO 6000`, `L40S` und `Mac mini M4 Pro 48 GB`, Rohdaten in [`NandoTheessen/local-ai-benchmarks`](https://github.com/NandoTheessen/local-ai-benchmarks)) sowie klar markierte geprüfte Primärreferenzen für weitere Mac- und AMD/Intel-Stufen.

---

## Schnellübersicht nach Hardware-Stufe

Im [**Interaktiven Hardware-Finder (DE)**](https://nandotheessen.github.io/local-ai-hardware-matrix/?lang=de) kannst du GPU-Generation, RAM, PCIe Gen3 vs. Gen4/5 und deinen Einsatzzweck (`Coding`, `Personal-Agent & Dokumente`, `Schnelle Subagents`, `Vision / GUI`) direkt anklicken.

### NVIDIA-Grafikkarten (ab 8 GB VRAM & 16 GB RAM)

| Hardware-Stufe | Bester Single-Thread (`C=1`) | Tempo & Kontext (`C=1`) | Beste parallele Agenten (`C=2 bis 4`) | Tempo & Kontext (`C=2 bis 4`) | Basis |
|---|---|---|---|---|---|
| **8 GB VRAM + 16 GB RAM** *(RTX 3070 / 3070 Ti / 4060 / 5060)* | **Qwen 4** (`97,1`) · **Mistral 5 Compact** (`32,2` kalte NVMe) | `97,1` Qwen · `32,2` Mistral *(RTX 3070 / 3070 Ti)* | **Qwen 4 35B A3B** (`llama.cpp` / `NInfer`, max `C=2`) | `~25–45 tok/s` gesamt · `2×32K` | Gemessen (`C=1`) |
| **8 GB VRAM + 32 GB RAM** *(RTX 3070 / 3070 Ti / 4060 / 5060)* | **Mistral 5 Nano** (`Strata 0.2.44 IQ2_S` / `IQ3_S`) | **`66,8–68,0 tok/s`** (`64K`) · **`256K`** (`IQ3_S`, `10/10` HE) | **Qwen 4 35B A3B** (`NInfer STQ-4.5b`, max `C=2`) | `~55–85 tok/s` gesamt · `2×32K` | Gemessen (`C=1`) |
| **10 GB VRAM + 16–32 GB RAM** *(RTX 3080 10G)* | **Muse Glimmer 1.5** (`NInfer IQ2_XS`, `sk4v4`) | `70,4 → 54,5 tok/s` · `128K` *(RTX 3080)* | **Muse Glimmer 1.5** (`NInfer IQ2_XS`, `2×64K`) | `~95–120 tok/s` gesamt · `2×64K` | Gemessen |
| **12 GB VRAM + 32 GB RAM** *(RTX 3060 12G / 3080 Ti / 4070 Ti / 5070)* | **Glimmer 1.5** (`NInfer DF2` `147–153`, `100` @ `242K`) · **Basalt `512K`** | `147–153 tok/s` Code · `256K–512K` (`0 MB/s` Disk) | **Qwen 4:** `Basalt 5070` (**`316`**!) · **Glimmer:** `NInfer` (`165`) · **Mistral:** `NInfer` (`95`) | **Qwen 4:** **`316`** (`100`/s) · **Glimmer:** `121–165` · **Mistral:** `90–95` | Gemessen |
| **12 GB VRAM + 64 GB RAM** *(RTX 3060 / 3080 Ti / 4070 Ti / 5070)* | **Mistral 5 Nano** (`NInfer MXFP4` verlustfrei auf `3060`) / **Glimmer** | `43,4 → 35,2` verlustfrei `256K` (`3060`) bis `153 tok/s` | **Mistral 5 Nano** (`NInfer STQ-2.5bit`) / **Qwen 4** (`316`) | `~140–316 tok/s` gesamt (`0` Disk-Spill!) · `4×128K` (`524K`) | Gemessen |
| **16 GB Blackwell + 32–64 GB RAM** *(RTX 5060 Ti 16G / 5070 Ti / 5080)* | **Glimmer** (`Basalt STQ-3.00` **`406,7`**!) · **Mistral** (`Strata 198` / `NInfer 1M`) | **`406,7 tok/s`** Code (`137` @ `482K`) · **`1M` verlustfrei** (`104 → 69`) | **Tempo:** Glimmer `NInfer DF2` (`311`) · **524K:** `Basalt` (`199`) · **Subagents:** Qwen 4 (`439`) | **`311–439 tok/s` gesamt** (`90–162`/s) · `4×64K–4×128K` | Gemessen |
| **24 GB Enthusiast** *(RTX 3090 / 4090 / PRO 4000)* | **3090:** Glimmer `Strata IQ3_XXS` (`279 tok/s`) · **4090:** Mistral `Basalt-40 MXFP4` (`221 tok/s`, `1M`) | `221–279 tok/s` · `512K–1M` | **Glimmer / Mistral 5** (`NInfer` / `Basalt-40`) | `200–320 tok/s` gesamt · `4×128K–1M` | Gemessen |
| **32 GB Blackwell** *(RTX 5090 / PRO 4500)* | **Mistral 5** (`Basalt MXFP4`, `495 tok/s`, `17,2K` pp) · **Glimmer** (`Basalt STQ-3.00`, `347 tok/s`) | `347–495 tok/s` · `1M` (`4/4` @ `965K`) | **Glimmer STQ-3.00 / Mistral MXFP4** (`Basalt`) | `350–500+ tok/s` gesamt · `4×256K` (`1M`) | Gemessen |
| **48–96 GB Workstation** *(RTX PRO 6000 / 2× 3090)* | **All-VRAM MXFP4 / MXFP8** (`Basalt` / `vLLM`) | `333–500+ tok/s` · `1M` komplett im VRAM | **Mehrere Modelle parallel** (`vLLM` / `SGLang`) | `8–64+` parallele Streams | Gemessen |

### Apple Silicon Macs & AMD/Intel-Workstations (ab 32 GB Mac-RAM)

| Hardware-Stufe | Bester Single-Thread (`C=1`) | Tempo & Kontext (`C=1`) | Beste parallele Agenten (`C=2 bis 4`) | Praxis-Einordnung | Basis |
|---|---|---|---|---|---|
| **32 GB Mac** *(M-Pro / Max)* | **Muse Glimmer 1.5** (`mlx-lm` 4-Bit / `IQ3_XXS`) | `~25–45 tok/s` · `64K–128K` (`0` Swap) | **Muse Glimmer 1.5** (`llama-server --parallel 2`) | macOS lässt ~22–24 GB frei; 35-GB+-Modelle wie Qwen 4 oder Mistral 5 swappen auf 32 GB. | Geprüfte Ref |
| **48 GB Mac** *(M4/M5 Pro)* | **Qwen 4 35B A3B** (`llama.cpp` `UD-Q4_K_M`, Lazy-PLE) | **`66,6 tok/s` Code** (`MTP 3`) · `131K–256K` (`0,00 GB` Swap!) | **Qwen 4 / Glimmer 1.5** (`--parallel 2 --cache-ram 4096`) | Gemessen bei ~40–65 W Stromverbrauch; `--cache-ram 4096` senkt 100K-Chatwechsel von `3 min 39 s` auf `0,53 s` (`414x`!). | Gemessen |
| **64 GB Mac** *(Pro / Max)* | **Glimmer 1.5 Q5_K_M** / **Mistral 5 IQ3_S** (`mlx-lm` / `Strata`) | `~45–85 tok/s` · `256K–512K` | **Glimmer / Qwen 4** (`--parallel 4 --cache-ram 8192`) | Sauber ohne Swap sowohl für Mistral 5 Nano (95B) als auch für 30B Dense nahe BF16. | Geprüfte Ref |
| **128–256 GB Mac Studio** *(Max / Ultra)* | **DeepSeek V4 Flash 284B** (`DwarfStar ds4`) | `26–40+ tok/s` (`76 %` SWE Ref) | **Mistral 5 MXFP4 + Glimmer Q8_0** parallel im RAM | Zwei Modelle gleichzeitig geladen für sofortiges Routing in Hermes oder Oh My Pi. | Geprüfte Ref |
| **32 GB AMD R9700 / Arc B70 & 128 GB Strix Halo** | **R9700/B70:** Glimmer (`Strata`, `94–133 tok/s`) · **Halo:** Mistral 5 (`Colibrì O_DIRECT`) | `94–133` (`32G`) · `35–60` (`Halo`) | `llama.cpp` Vulkan/ROCm oder `Colibrì` (`COLI_PARK=1`) | `O_DIRECT` bringt `+65 %` auf Strix Halo; Radiance hält `2,1M` KV auf R9700. | Geprüfte Ref |

---

## Die 4 wichtigsten Praxis-Regeln für lokale Agenten

1. **Keine Agenten-Engine nach `C=1`-Benchmarks auswählen (`Ember v2.2.0` 11,3x-Falle):**
   Moderne Agenten schicken selbst bei einem einzelnen Nutzer parallele oder kurze Nebenanfragen (Titel, Memory-Zusammenfassung, `/advisor`, Cron-Jobs). Auf unserer 16-GB-RTX-5070-Ti schaffte `Ember v2.2.0` bei `C=1` zwar `208–257 tok/s`, brach bei `C=4` aber auf **`28,6 s` Wartezeit / `48,8 s` Gesamtzeit** ein (kompletter Cache-Verlust bei jedem Wechsel, gegen **`0,30 s` / `4,3 s`** bei `NInfer`). Auch `Strata v0.2.44` erlaubt auf Mistral 5 Nano nur `PARALLEL_MAX=1`.
2. **30B-Dense schlägt ausgelagerte MoEs bei `C=4` Subagents auf 12-GB-GPUs:**
   Weil **Muse Glimmer 1.5 30B** komplett im VRAM bleibt (`0 MB/s` Disk), liest die GPU die Gewichte einmal gemeinsam für alle 4 parallelen Agenten: **`42,0 → 162,6 tok/s` (`3,87x` Skalierung)** auf einer echten 12-GB-RTX-4070-Ti.
3. **Erst `HarnessTax` (`2,1x–5,1x`) senken, dann neue Hardware kaufen:**
   Der Wechsel von aufgeblähten Harnesses plus geschwätzigen Modellen zu **Vanilla Pi** (`<1K` Prompt) oder **Oh My Pi** (Hashline-Edits, `61 %` weniger Retry-Tokens) mit **Muse Glimmer 1.5** (`66,2K` statt `205,1K` Tokens/Aufgabe bei Qwen 4) reduziert die lokale Rechenlast pro gelöster Aufgabe um das **5- bis 10-Fache**. Isoliere Bash-Agenten immer über **Gondolin** (Pi Micro-VM), **Docker Sandboxes** oder **OpenShell / NemoClaw**.
4. **Upgrade-Reihenfolge: Engine (`0 €`) > Arbeitsspeicher > PCIe > GPU:**
   - Der Sprung von `32 GB` auf `64 GB` RAM beseitigt den NVMe-Spill bei Mistral 5 Nano komplett (`95,3 tok/s` auf echter 12-GB-GPU + 32 GB RAM vs. `230,5 tok/s` bei `0 MB/s` Disk auf echter 16-GB-RTX-5080 + 64 GB RAM).
   - PCIe Gen3 x16 mit langsamem RAM bremste Mistral 5 Nano um **1,46x bis 1,78x**, selbst bei schnellerer NVMe. Auf älteren Gen3-Boards fährst du mit dem vollständig im VRAM liegenden **Muse Glimmer 1.5** deutlich besser.

---

## Auf dem Laufenden bleiben (Kostenlose Newsletter)

Wenn dir diese Matrix Stunden an Ausprobieren oder einen Fehlkauf erspart hat, trag dich gern kostenlos ein:

- **Deutsch (`Nando on KI`):** [https://nandoonki.substack.com/subscribe](https://nandoonki.substack.com/subscribe)
- **English (`Nando on AI`):** [https://nandoonai.substack.com/subscribe](https://nandoonai.substack.com/subscribe)
- **YouTube (DE):** [@nandotheessen](https://www.youtube.com/@nandotheessen) · **X (EN):** [@goonishx](https://x.com/goonishx)

*Für Teams & Unternehmen: [https://devwire.technology](https://devwire.technology) · Impressum: [https://devwire.technology/impressum](https://devwire.technology/impressum)*
