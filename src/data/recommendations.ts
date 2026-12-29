import { buildCliGuide } from './cliRecipes';
import {
  EngineLink,
  HardwareQuery,
  RecommendationResult,
  StackOption,
  TrapWarning,
  UpgradeAdvice,
} from './types';

export const ENGINES: Record<string, EngineLink> = {
  ninfer: {
    name: 'NInfer-all',
    url: 'https://github.com/iamwavecut/ninfer-all',
    multiSlotSafe: true,
  },
  basalt: {
    name: 'Basalt',
    url: 'https://github.com/jesdga95/basalt',
    multiSlotSafe: true,
  },
  basalt40: {
    name: 'Basalt-RTX40',
    url: 'https://github.com/FahadAlAlawi/Basalt-RTX40',
    multiSlotSafe: true,
  },
  strata: {
    name: 'Strata',
    url: 'https://github.com/Niko1221/Strata',
    multiSlotSafe: false,
  },
  ember: {
    name: 'Ember v2.2.0',
    url: 'https://github.com/Kryzern/ember-engine',
    multiSlotSafe: false,
  },
  llamacpp: {
    name: 'llama.cpp',
    url: 'https://github.com/ggml-org/llama.cpp',
    multiSlotSafe: true,
  },
  mlx: {
    name: 'mlx-lm / oMLX',
    url: 'https://github.com/ml-explore/mlx-lm',
    multiSlotSafe: true,
  },
  colibri: {
    name: 'Colibrì',
    url: 'https://github.com/JustVugg/colibri',
    multiSlotSafe: true,
  },
  ds4: {
    name: 'DwarfStar (ds4)',
    url: 'https://github.com/antirez/ds4',
    multiSlotSafe: true,
  },
  vllm: {
    name: 'vLLM / SGLang',
    url: 'https://github.com/vllm-project/vllm',
    multiSlotSafe: true,
  },
};

function makeHarnessTip(q: HardwareQuery) {
  if (q.concurrency === 'multi_agent') {
    return {
      en: 'For C=2 to C=4 parallel agents, harness prompt weight multiplies across every active slot. Vanilla Pi (<1K core prompt) or Oh My Pi (Hashline edits, -61% retry tokens) keep context lean, while Hermes Agent, Paperclip, or OpenClaw inside OpenShell/NemoClaw handle parallel workers safely.',
      de: 'Bei 2 bis 4 parallelen Agenten multipliziert sich der System-Prompt auf jeden aktiven Slot. Vanilla Pi (<1K Basis-Prompt) oder Oh My Pi (Hashline-Edits, 61 % weniger Retry-Tokens) halten den Kontext schlank. Für Always-on-Agenten oder Worker-Pools passen Hermes Agent, Paperclip oder OpenClaw in einer OpenShell/NemoClaw-Sandbox.',
    };
  }
  if (q.concurrency === 'single_agent') {
    return {
      en: 'Even a single coding or personal agent sends short side-requests (title generation, memory summaries, /advisor checks). Always keep prefix caching active and avoid single-slot engines that wipe your KV cache on every side call. Wrap host-bash agents in Gondolin (Pi micro-VM) or OpenShell.',
      de: 'Selbst ein einzelner Coding- oder Personal-Agent schickt kurze Nebenanfragen (Titel, Memory-Zusammenfassung, /advisor). Lass Prefix-Caching immer aktiv und meide Single-Slot-Engines, die bei jeder Nebenanfrage deinen KV-Cache leeren. Isoliere Bash-Agenten über Gondolin (Pi Micro-VM) oder OpenShell.',
    };
  }
  const canEmber = q.platform === 'nvidia' && q.vramGb >= 16 && q.nvidiaArch === 'blackwell';
  return {
    en: canEmber
      ? 'In pure single-thread chat or document sessions (C=1), single-slot engines like Strata or Ember v2.2.0 are completely safe and often fastest. Keep prefix caching on so follow-up turns skip re-reading your document.'
      : 'In pure single-thread chat or document sessions (C=1), single-slot engines like Strata are completely safe and often fastest. Keep prefix caching on so follow-up turns skip re-reading your document.',
    de: canEmber
      ? 'Bei einem einzelnen Chat oder Dokument (C=1) funktionieren Single-Slot-Engines wie Strata oder Ember v2.2.0 problemlos und liefern oft das höchste Tempo. Lass Prefix-Caching an, damit Folgefragen das Dokument nicht neu einlesen.'
      : 'Bei einem einzelnen Chat oder Dokument (C=1) funktionieren Single-Slot-Engines wie Strata problemlos und liefern oft das höchste Tempo. Lass Prefix-Caching an, damit Folgefragen das Dokument nicht neu einlesen.',
  };
}

function buildTraps(q: HardwareQuery, primary: StackOption): TrapWarning[] {
  const traps: TrapWarning[] = [];

  // 1. Multi-stream traps
  if (q.concurrency !== 'single') {
    if (q.platform === 'nvidia' && q.vramGb >= 16 && q.nvidiaArch === 'blackwell') {
      traps.push({
        id: 'ember-kv-eviction',
        severity: 'critical',
        title: {
          en: 'Avoid Ember v2.2.0 for multi-stream or side-call agents (11.3x penalty)',
          de: 'Kein Ember v2.2.0 für parallele Agenten oder Nebenanfragen (11,3x langsamer)',
        },
        body: {
          en: 'Ember v2.2.0 flies at 208 to 257 tok/s in strict C=1, but its global req_lock holds only one KV slot. Alternating 4 threads wiped the cache on every turn (28.6s TTFT / 48.8s wall vs. 0.30s / 4.3s on NInfer).',
          de: 'Ember v2.2.0 rennt bei strengem C=1 mit 208 bis 257 tok/s, hält über req_lock aber nur einen einzigen KV-Slot. Bei 4 parallelen Streams löschte jeder Wechsel den kompletten Cache (28,6 s Wartezeit statt 0,30 s bei NInfer).',
        },
      });
    }

    if (
      primary.modelName.includes('Mistral 5 Nano') ||
      q.goal === 'personal_long_ctx'
    ) {
      traps.push({
        id: 'strata-parallel-max-1',
        severity: 'critical',
        title: {
          en: 'Strata v0.2.44 hardcodes PARALLEL_MAX=1 on Mistral 5 Nano',
          de: 'Strata v0.2.44 erlaubt bei Mistral 5 Nano nur PARALLEL_MAX=1',
        },
        body: {
          en: 'Strata is great for C=1 solo chat on Mistral 5 Nano, but serializes concurrent agent calls. Use NInfer-all (STQ-2.5bit) or Basalt (MXFP4) whenever subagents, heartbeats, or multiple chats run together.',
          de: 'Strata ist stark für einzelnen Chat auf Mistral 5 Nano, reiht parallele Anfragen aber hart hintereinander. Nutze NInfer-all (STQ-2.5bit) oder Basalt (MXFP4), sobald Subagents, Cron-Jobs oder mehrere Chats parallel laufen.',
        },
      });
    }
  }

  // 2. PCIe Gen3 trap for MoE on NVIDIA
  if (q.platform === 'nvidia' && q.pcieGen === 'gen3' && q.vramGb <= 24) {
    traps.push({
      id: 'pcie-gen3-moe',
      severity: 'warning',
      title: {
        en: 'PCIe Gen3 + slow RAM slows offloaded MoEs by 1.46x to 1.78x',
        de: 'PCIe Gen3 und langsamer RAM bremsen ausgelagerte MoE-Modelle um 1,46x bis 1,78x',
      },
      body: {
        en: 'Our matched two-host RTX 5070 12 GB test proved PCIe Gen3 x16 + 19.8 GB/s RAM slowed Mistral 5 Nano from 75.7 down to 51.8 tok/s even with a 34% faster NVMe. Prefer VRAM-resident dense Muse Glimmer 1.5 (0 MB/s spill) on Gen3 boards.',
        de: 'Unser direkter Vergleich zweier RTX 5070 12 GB zeigte: PCIe Gen3 x16 mit 19,8 GB/s RAM drückte Mistral 5 Nano von 75,7 auf 51,8 tok/s, obwohl die NVMe 34 % schneller war. Auf Gen3-Boards fährst du mit dem vollständig im VRAM liegenden Muse Glimmer 1.5 (0 MB/s Disk) deutlich stabiler.',
      },
    });
  }

  // 3. Real 12 GB VRAM headroom note
  if (q.platform === 'nvidia' && q.vramGb === 12) {
    traps.push({
      id: 'real-12gb-vram-margin',
      severity: 'warning',
      title: {
        en: '12 GB VRAM multi-stream ceiling on dense 30B: 4x32K or 2x64K',
        de: '12-GB-VRAM-Grenze im Multi-Stream beim 30B-Dense-Modell: 4x32K oder 2x64K',
      },
      body: {
        en: 'On 12 GB cards (RTX 3080 Ti / 4070 Ti / 5070), Muse Glimmer 1.5 runs cleanly up to 4x32K (IQ3_XXS solo) or 2x64K (IQ2_XS + DFlash-2) with zero disk spill. Basalt STQ-3.00 fits 512K in solo C=1 on 12 GB Blackwell (spec=0), but multi-stream Basalt STQ-3.00 requires 16 GB VRAM (misses 12 GB by 160 to 270 MiB).',
        de: 'Auf 12-GB-Karten (RTX 3080 Ti / 4070 Ti / 5070) läuft Muse Glimmer 1.5 im Multi-Stream stabil bis 4x32K (IQ3_XXS solo) oder 2x64K (IQ2_XS + DFlash-2) ohne Disk-Spill. Basalt STQ-3.00 passt im Einzelbetrieb (C=1, spec=0) mit 512K auf 12 GB Blackwell, braucht für Multi-Stream aber 16 GB VRAM (auf 12 GB fehlen 160 bis 270 MiB).',
      },
    });
  }

  // 3b. Real 8 GB Dense 30B boundary (empirically measured on RTX 3070 Ti)
  if (q.platform === 'nvidia' && q.vramGb === 8) {
    traps.push({
      id: 'dense-30b-8gb-boundary',
      severity: 'warning',
      title: {
        en: '8 GB GPU rule: Sparse MoE beats Dense 30B by 15x to 20x',
        de: '8-GB-GPU-Regel: Sparse-MoE schlägt 30B-Dense um Faktor 15 bis 20',
      },
      body: {
        en: 'Measured on a physical 8 GB RTX 3070 Ti: dense 30B Muse Glimmer 1.5 spills 11 FFN layers to CPU and drops to 2.2 to 4.0 tok/s. Sparse MoE Mistral 5 Nano (46 to 68 tok/s, 256K fit) and Qwen 4 (97.1 tok/s) run 15x to 20x faster. Dense 30B wakes up at 10 GB VRAM (70.4 tok/s on RTX 3080).',
        de: 'Gemessen auf einer 8-GB-RTX-3070-Ti: Das 30B-Dense-Modell Muse Glimmer 1.5 lagert 11 FFN-Layer auf die CPU aus und fällt auf 2,2 bis 4,0 tok/s ab. Die Sparse-MoEs Mistral 5 Nano (46 bis 68 tok/s, 256K Kontext) und Qwen 4 (97,1 tok/s) sind 15x bis 20x schneller. 30B-Dense wacht ab 10 GB VRAM auf (70,4 tok/s auf RTX 3080).',
      },
    });
  }

  // 4. Mistral 5 Nano quant floor & FP4 KV trap
  if (
    primary.modelName.includes('Mistral 5 Nano') ||
    (q.platform === 'nvidia' && q.vramGb <= 12 && q.goal === 'personal_long_ctx')
  ) {
    traps.push({
      id: 'mistral-quant-floor',
      severity: 'warning',
      title: {
        en: 'Keep Mistral 5 Nano at STQ-2.5bit / IQ2_S or higher, and use FP8 KV (never FP4 KV)',
        de: 'Mistral 5 Nano nicht unter STQ-2.5bit / IQ2_S drücken und bei FP8-KV bleiben',
      },
      body: {
        en: 'Single-turn HumanEval stays 97.6% at 2.25 bpw (IQ2_XXS), hiding a -13.3 pt drop on multi-file DeepSWE. Also keep KV at native FP8 (only 5.0 KiB/tok, ~2.5 GiB for 524K): 4-bit KV hurts document recall while saving almost nothing.',
        de: 'Einfache Code-Tests bleiben bei 2,25 bpw (IQ2_XXS) zwar bei 97,6 %, verstecken aber einen Einbruch um 13,3 Punkte bei echten DeepSWE-Aufgaben. Lass den KV-Cache auf nativem FP8 (nur 5,0 KiB/Token, ~2,5 GiB für 524K): 4-Bit-KV schadet dem Abruf und spart kaum VRAM.',
      },
    });
  }

  // 5. DFlash-2 reversal on NInfer int8 past 128K
  if (
    primary.modelName.includes('Muse Glimmer') &&
    primary.engine.name === 'NInfer-all'
  ) {
    traps.push({
      id: 'dflash2-reversal',
      severity: 'tip',
      title: {
        en: 'NInfer DFlash-2 rule: use sk4v4 KV or turn --spec none past 128K',
        de: 'NInfer DFlash-2 Regel: ab 128K Kontext sk4v4-KV nutzen oder --spec none setzen',
      },
      body: {
        en: 'On NInfer with int8 KV, DFlash-2 flips net-negative by 131K (-19%) and slows 960K decode by -63% (10.5 vs. 28.2 tok/s). Using --kv-dtype sk4v4 (validated 100% multi-hop) keeps decode flat up to 483K; on Basalt (Blackwell), DFlash-2 stays +57% to +471% faster all the way to 1M.',
        de: 'Mit int8-KV fällt DFlash-2 bei NInfer ab 131K ins Minus (-19 %) und bremst bei 960K um 63 % (10,5 statt 28,2 tok/s). Mit --kv-dtype sk4v4 (100 % Multi-Hop bestanden) bleibt das Tempo bis 483K stabil. Bei Basalt (Blackwell) bleibt DFlash-2 bis 1M im Plus (+57 % bis +471 %).',
      },
    });
  }

  // 6. Qwen 4 Strata v2 vs v3 warning
  if (primary.modelName.includes('Qwen 4') && primary.engine.name === 'Strata') {
    traps.push({
      id: 'strata-v2-vs-v3',
      severity: 'warning',
      title: {
        en: 'Use Strata Compact v3 (15.26 GB), never outdated Compact v2',
        de: 'Immer Strata Compact v3 (15,26 GB) nutzen, nie das alte Compact v2',
      },
      body: {
        en: 'Old Compact v2 (11.49 GB) collapsed to 38.9% on AIME 2024 in our lab. Compact v3 recovers +44.4 points (83.3% AIME, 93.3% HumanEval), and Balanced v3 hits 94.4% AIME.',
        de: 'Das alte Compact v2 (11,49 GB) fiel im Test auf 38,9 % bei AIME 2024 ab. Compact v3 holt +44,4 Punkte zurück (83,3 % AIME, 93,3 % HumanEval), Balanced v3 liegt bei 94,4 % AIME.',
      },
    });
  }

  // 7. Apple Silicon traps
  if (q.platform === 'apple') {
    if (q.appleRamGb === 32) {
      traps.push({
        id: 'mac-32gb-wired-cap',
        severity: 'warning',
        title: {
          en: 'macOS leaves ~22 to 24 GB wired memory on a 32 GB Mac',
          de: 'macOS lässt auf einem 32-GB-Mac effektiv ~22 bis 24 GB nutzbaren Speicher',
        },
        body: {
          en: 'Qwen 4 35B Q4 (35.2 GB on disk) and Mistral 5 Nano (32 to 59 GB) exceed 32 GB Mac headroom and trigger SSD swapping or degraded 2-bit quants. Dense Muse Glimmer 1.5 (10 to 16 GB) or Qwen 3.8 27B Q4 stays fast at 0 GB swap.',
          de: 'Qwen 4 35B Q4 (35,2 GB auf SSD) und Mistral 5 Nano (32 bis 59 GB) sprengen das Budget eines 32-GB-Macs und drücken dich in Swap oder zu stark komprimierte 2-Bit-Quants. Muse Glimmer 1.5 (10 bis 16 GB) oder Qwen 3.8 27B Q4 laufen dagegen komplett ohne Swap.',
        },
      });
    }
    traps.push({
      id: 'mac-llamacpp-flags',
      severity: 'tip',
      title: {
        en: 'Two mandatory llama.cpp Mac rules: keep Flash Attention ON and set --cache-ram 4096',
        de: 'Zwei Pflicht-Regeln für llama.cpp auf dem Mac: Flash Attention AN und --cache-ram 4096',
      },
      body: {
        en: 'In our 2-hour Mac mini M4 Pro benchmark, disabling Flash Attention looked faster at 0K but dropped -39% at 32K. Setting --cache-ram 4096 cut 100K chat switches from 3m 39s to 0.53s (414x faster). Turn MTP drafting OFF for prose (-15%) and ON for code (+58%).',
        de: 'In unserem 2-Stunden-Test auf dem Mac mini M4 Pro wirkte Flash Attention OFF bei 0K kurz schneller, brach bei 32K aber um 39 % ein. Mit --cache-ram 4096 sank der Wechsel zurück in einen 100K-Chat von 3 min 39 s auf 0,53 s (414x schneller). MTP-Drafting bei Code AN (+58 %), bei reiner Prosa AUS (-15 %).',
      },
    });
  }

  // 8. 8 GB + 16 GB RAM warning
  if (q.platform === 'nvidia' && q.vramGb === 8 && q.systemRamGb === 16) {
    traps.push({
      id: '8gb-16gb-floor',
      severity: 'tip',
      title: {
        en: 'Entry floor reality: skip 55 GB lossless packs, stick to 10 to 15 GB packs',
        de: 'Realität auf 8 GB VRAM + 16 GB RAM: Finger weg von 55-GB-Paketen',
      },
      body: {
        en: 'Lossless Mistral 5 Nano MXFP4 misses 8.0 GiB VRAM by 213 MiB and spills heavily to NVMe on 16 GB RAM. Qwen 4 Strata Compact v3 (97 tok/s) or Muse Glimmer 1.5 IQ2_XS fits your memory budget cleanly today.',
        de: 'Verlustfreies Mistral 5 Nano MXFP4 verfehlt 8,0 GiB VRAM um 213 MiB und lagert bei 16 GB RAM massiv auf die SSD aus. Qwen 4 Strata Compact v3 (97 tok/s) oder Muse Glimmer 1.5 IQ2_XS passen sauber in dein Speicherbudget.',
      },
    });
  }

  // 9. Vision overhead on <= 12 GB
  if (q.goal === 'vision_gui' && q.platform === 'nvidia' && q.vramGb <= 12) {
    traps.push({
      id: 'vision-vram-overhead',
      severity: 'warning',
      title: {
        en: 'Vision encoder (ViT-G/14) adds 1.6 to 3.6 GiB VRAM on top of text weights',
        de: 'Der Vision-Encoder (ViT-G/14) braucht zusätzlich 1,6 bis 3,6 GiB VRAM',
      },
      body: {
        en: 'Our 12 GB multi-stream numbers were measured text-only. When turning on screenshots/browser automation (Open Instinct, Browser Use), drop to IQ2_XS and cap context to 32K to 64K on 12 GB, or step up to 16 GB VRAM.',
        de: 'Unsere 12-GB-Messwerte entstanden im reinen Textbetrieb. Wenn du Screenshots oder Browser-Automatisierung (Open Instinct, Browser Use) aktivierst, geh auf 12 GB auf IQ2_XS plus 32K bis 64K Kontext runter, oder plane 16 GB VRAM ein.',
      },
    });
  }

  return traps;
}

function buildUpgradeRoi(q: HardwareQuery): UpgradeAdvice {
  if (q.platform === 'apple') {
    if (q.appleRamGb === 32) {
      return {
        headline: {
          en: 'Best upgrade step: 48 GB to 64 GB Unified Memory',
          de: 'Sinnvollster nächster Schritt: 48 GB bis 64 GB Unified Memory',
        },
        detail: {
          en: 'Jumping from 32 GB to 48 GB unlocks Qwen 4 35B UD-Q4_K_M at 0 GB swap (66.6 tok/s code, 250K context verified on our M4 Pro Mac mini) and brings Mistral 5 Nano into full memory without SSD thrashing.',
          de: 'Der Sprung von 32 GB auf 48 GB schaltet Qwen 4 35B UD-Q4_K_M komplett ohne Swap frei (66,6 tok/s Code, 250K Kontext gemessen auf unserem M4 Pro Mac mini) und bringt Mistral 5 Nano sauber in den Arbeitsspeicher.',
        },
      };
    }
    if (q.appleRamGb === 48 || q.appleRamGb === 64) {
      return {
        headline: {
          en: 'Best upgrade step: 128 GB M-Max for 284B frontier MoEs',
          de: 'Sinnvollster nächster Schritt: 128 GB M-Max für 284B-MoE-Modelle',
        },
        detail: {
          en: '48 to 64 GB already covers 30B to 95B local models at ~40 to 65 W wall power. Only upgrade to 128 GB M-Max if you want DeepSeek V4 Flash (284B) at 26 to 40 tok/s via DwarfStar (ds4) or two models loaded side-by-side.',
          de: '48 bis 64 GB decken 30B- bis 95B-Modelle bei ~40 bis 65 W Stromverbrauch bereits hervorragend ab. Ein Sprung auf 128 GB M-Max lohnt sich erst, wenn du DeepSeek V4 Flash (284B) mit 26 bis 40 tok/s über DwarfStar (ds4) oder zwei Modelle parallel laden willst.',
        },
      };
    }
    return {
      headline: {
        en: 'You are past the memory wall: optimize routing and harnesses first',
        de: 'Speicher ist nicht mehr dein Engpass: Optimiere zuerst Harness und Routing',
      },
      detail: {
        en: 'With 128 GB+ Unified Memory, your biggest win is pairing a lean harness (Pi / Oh My Pi) with multi-model routing in Hermes Agent or Paperclip rather than buying more RAM.',
        de: 'Mit 128 GB+ Unified Memory holst du den größten Hebel über einen schlanken Harness (Pi / Oh My Pi) und Multi-Modell-Routing in Hermes Agent oder Paperclip heraus, nicht über noch mehr RAM.',
      },
    };
  }

  if (q.platform === 'amd_intel') {
    return {
      headline: {
        en: 'Priority 1: Engine choice ($0) before touching hardware',
        de: 'Priorität 1: Richtige Engine (0 €), erst danach Hardware anfassen',
      },
      detail: {
        en: 'On AMD/Intel GPUs and Strix Halo, switching from stock defaults to Strata, Colibrì (O_DIRECT gave +65% on Strix Halo), or Radiance (R9700) delivers bigger gains than a minor hardware bump.',
        de: 'Auf AMD/Intel-GPUs und Strix Halo bringt der Wechsel von Standard-Tools auf Strata, Colibrì (O_DIRECT lieferte +65 % auf Strix Halo) oder Radiance (R9700) oft mehr Tempo als ein teurer Hardware-Tausch.',
      },
    };
  }

  // NVIDIA upgrade ROI logic: exhaustive by VRAM tier so lower tiers never fall through to 32 GB+
  if (q.vramGb <= 10) {
    if (q.systemRamGb === 16) {
      return {
        headline: {
          en: 'Upgrade order: 1) Engine ($0) -> 2) 32 GB System RAM -> 3) 12 to 16 GB GPU',
          de: 'Upgrade-Reihenfolge: 1) Engine (0 €) -> 2) 32 GB System-RAM -> 3) 12 bis 16 GB GPU',
        },
        detail: {
          en: 'Moving from 16 GB to 32 GB RAM lets 31.7 GiB Mistral 5 Nano IQ2_S fit in memory without heavy SSD streaming. Stepping up to a 12 GB or 16 GB GPU then unlocks C=4 parallel agents and 256K to 524K context.',
          de: 'Der Sprung von 16 GB auf 32 GB RAM bringt 31,7 GiB Mistral 5 Nano IQ2_S komplett in den Arbeitsspeicher ohne dauerhaftes SSD-Streaming. Danach schaltet eine 12-GB- oder 16-GB-GPU C=4 parallele Agenten und 256K bis 524K Kontext frei.',
        },
      };
    }
    return {
      headline: {
        en: 'Your RAM is ready: next real unlock is a 12 GB or 16 GB GPU',
        de: 'Dein RAM reicht schon: Der nächste echte Sprung ist eine 12-GB- oder 16-GB-GPU',
      },
      detail: {
        en: `With ${q.systemRamGb} GB System RAM, GPU VRAM (${q.vramGb} GB) is now your real bottleneck. Jumping to 12 GB unlocks C=4 parallel agents (121 to 165 tok/s on Glimmer 1.5, 316 tok/s on Qwen 4 Blackwell, 4x128K on Mistral 5 Nano); jumping to 16 GB Blackwell unlocks 406.7 tok/s C=1 Glimmer and 311 to 439 tok/s C=4.`,
        de: `Mit ${q.systemRamGb} GB System-RAM ist das GPU-VRAM (${q.vramGb} GB) jetzt dein echter Engpass. 12 GB schalten C=4 parallele Agenten frei (121 bis 165 tok/s auf Muse Glimmer 1.5, 316 tok/s auf Qwen 4 Blackwell, 4x128K auf Mistral 5 Nano); 16 GB Blackwell bringen 406,7 tok/s im C=1 auf Glimmer und 311 bis 439 tok/s im C=4.`,
      },
    };
  }

  if (q.vramGb === 12) {
    if (q.systemRamGb <= 32 && q.goal === 'personal_long_ctx') {
      return {
        headline: {
          en: 'For Mistral 5 Nano: 32 GB -> 64 GB RAM eliminates NVMe spill completely',
          de: 'Für Mistral 5 Nano beseitigt 32 GB -> 64 GB RAM den NVMe-Spill komplett',
        },
        detail: {
          en: 'On 32 GB RAM, Mistral 5 Nano spills 0.2 to 0.7 GB/s to NVMe (95 tok/s agg on RTX 4070 Ti). Upgrading to 64 GB RAM holds all weights in memory (zero disk spill; on physical 16 GB RTX 5080 + 64 GB RAM we measured 230.5 tok/s agg at 4x128K). Only upgrade GPU VRAM first if you primarily run dense Muse Glimmer 1.5.',
          de: 'Bei 32 GB RAM lagert Mistral 5 Nano 0,2 bis 0,7 GB/s auf die NVMe aus (95 tok/s gesamt auf RTX 4070 Ti). Mit 64 GB RAM bleiben alle Gewichte im Speicher (null Disk-Spill; auf einer 16-GB-RTX-5080 + 64 GB RAM haben wir 230,5 tok/s gesamt bei 4x128K gemessen). Mehr VRAM lohnt sich zuerst nur für das Dense-Modell Muse Glimmer 1.5.',
        },
      };
    }
    return {
      headline: {
        en: q.systemRamGb >= 64
          ? 'Your RAM is solved: 16 GB Blackwell or used 24 GB GPU is the next unlock'
          : 'For dense coding agents: 12 GB -> 16 GB Blackwell is the biggest unlock',
        de: q.systemRamGb >= 64
          ? 'Dein RAM reicht voll aus: 16 GB Blackwell oder gebrauchte 24-GB-GPU sind der nächste Sprung'
          : 'Für Dense-Coding-Agenten ist 12 GB -> 16 GB Blackwell der größte Sprung',
      },
      detail: {
        en: 'Moving from 12 GB to 16 GB VRAM unlocks Muse Glimmer 1.5 at C=4 with DFlash-2 (311 tok/s agg / 90 tok/s per stream) and 4x128K (524K agg) int8 KV at 99.4% HumanEval, plus clean Vision headroom.',
        de: 'Der Schritt von 12 GB auf 16 GB VRAM schaltet bei Muse Glimmer 1.5 sowohl C=4 mit DFlash-2 (311 tok/s gesamt / 90 tok/s pro Stream) als auch 4x128K (524K gesamt) int8-KV bei 99,4 % HumanEval plus Vision-Headroom frei.',
      },
    };
  }

  if (q.vramGb === 16) {
    if (q.systemRamGb <= 32) {
      return {
        headline: {
          en: 'Skip a 24 GB GPU for now: 64 GB RAM is the highest-ROI next step',
          de: 'Spare dir noch die 24-GB-GPU: 64 GB RAM haben den besten Hebel',
        },
        detail: {
          en: 'Your 16 GB GPU already flies on dense Muse Glimmer 1.5 (406.7 tok/s C=1, 311 tok/s C=4) and Qwen 4 (439 tok/s C=4). Adding 64 GB RAM unlocks 230.5 tok/s C=4 on Mistral 5 Nano STQ-2.5bit (0 MB/s disk) and 104 to 69 tok/s 1M lossless MXFP4.',
          de: 'Deine 16-GB-GPU rennt auf Muse Glimmer 1.5 (406,7 tok/s C=1, 311 tok/s C=4) und Qwen 4 (439 tok/s C=4) bereits extrem schnell. Mit 64 GB RAM schaltest du dazu 230,5 tok/s im C=4 auf Mistral 5 Nano STQ-2.5bit (0 MB/s Disk) und 104 bis 69 tok/s verlustfreies 1M MXFP4 frei.',
        },
      };
    }
    return {
      headline: {
        en: '16 GB VRAM + 64 GB+ RAM is already a consumer sweet spot',
        de: '16 GB VRAM + 64 GB+ RAM sind bereits ein extrem starker Sweet Spot',
      },
      detail: {
        en: 'You already hit 230.5 tok/s C=4 on Mistral 5 Nano (0 MB/s disk), 311 tok/s C=4 on Muse Glimmer 1.5, and 439 tok/s C=4 on Qwen 4. Only step up to 24 GB or 32 GB VRAM if you want 1M context in VRAM or two models loaded side-by-side.',
        de: 'Du erreichst damit schon 230,5 tok/s im C=4 auf Mistral 5 Nano (0 MB/s Disk), 311 tok/s auf Muse Glimmer 1.5 und 439 tok/s auf Qwen 4. Mehr VRAM (24 bis 32 GB) lohnt sich erst für 1M Kontext direkt im VRAM oder zwei parallele Modelle.',
      },
    };
  }

  if (q.vramGb === 24) {
    return {
      headline: {
        en: q.systemRamGb < 64
          ? '24 GB GPU is already peak consumer ROI: bump RAM to 64 GB next'
          : '24 GB (used RTX 3090 / 4090) + 64 GB+ RAM is peak consumer ROI',
        de: q.systemRamGb < 64
          ? '24-GB-GPU ist schon Preis-Leistungs-Spitze: Als Nächstes RAM auf 64 GB'
          : '24 GB (gebrauchte RTX 3090 / 4090) + 64 GB+ RAM sind der Preis-Leistungs-Sweet-Spot',
      },
      detail: {
        en: 'In our 8 h/day Germany TCO math, used 24 GB cards break even vs. hourly cloud in ~2.1 work-years, whereas new €4,925+ 32 GB / €15,669+ 96 GB workstation cards take 3.7 to 4.5+ years.',
        de: 'In unserer 8-h/Tag-Rechnung (DE, 0,35 €/kWh) amortisieren sich gebrauchte 24-GB-Karten gegenüber Cloud-Miete in ~2,1 Arbeitsjahren, neue 32-GB-/96-GB-Workstation-Karten erst nach 3,7 bis 4,5+ Jahren.',
      },
    };
  }

  return {
    headline: {
      en: 'Hardware is solved: optimize HarnessTax and multi-model routing',
      de: 'Die Hardware steht: Optimiere jetzt HarnessTax und Multi-Modell-Routing',
    },
    detail: {
      en: 'With 32 GB+ VRAM, you have 1M context and 200 to 500+ tok/s on deck. Biggest remaining win: cut 2.1x to 5.1x HarnessTax using Pi or Oh My Pi (Hashline) and route triage/heartbeats to Qwen 4 while keeping Glimmer 1.5 / Mistral 5 Nano for coding and deep context.',
      de: 'Mit 32 GB+ VRAM hast du 1M Kontext und 200 bis 500+ tok/s im Griff. Der größte verbleibende Hebel: 2,1x bis 5,1x HarnessTax über Pi oder Oh My Pi (Hashline) einsparen und Heartbeats an Qwen 4 routen, während Glimmer 1.5 / Mistral 5 Nano coden und analysieren.',
    },
  };
}

// ---------- Reusable Stack Recipes (Every number verified from master reports) ----------

function optQwen4Strata8GB(): StackOption {
  return {
    id: 'qwen4-strata-8gb',
    roleLabel: { en: 'Best 8 GB Speed (Runs Even on 16 GB RAM)', de: 'Bestes Tempo auf 8 GB VRAM (läuft ab 16 GB RAM)' },
    modelName: 'Qwen 4 35B A3B',
    modelLicense: 'Apache 2.0',
    quantPack: 'Strata Compact v3 (15.26 GB + disk PLE)',
    engine: ENGINES.strata,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on physical 8 GB RTX 3070 (PCIe 4 x8)',
      de: 'Gemessen auf echter 8-GB-RTX-3070 (PCIe 4 x8)',
    },
    decodeSpeed: { en: '97.1 tok/s code · 49.0 tok/s prose', de: '97,1 tok/s Code · 49,0 tok/s Prosa' },
    prefillOrTtft: { en: '2,776 tok/s prefill @ 29K', de: '2.776 tok/s Einlesen bei 29K' },
    contextCeiling: { en: '32K context (29K needle 3/3)', de: '32K Kontext (29K Fakten-Test 3/3)' },
    memoryBehavior: { en: '7.21 GiB VRAM · runs cleanly from 16 GB RAM up', de: '7,21 GiB VRAM · läuft sauber ab 16 GB RAM' },
    qualityAnchor: { en: '93.3% HumanEval · 83.3% AIME 2024', de: '93,3 % HumanEval · 83,3 % AIME 2024' },
    verdict: {
      en: 'On an 8 GB GPU (even with just 16 GB System RAM), Strata Compact v3 keeps the hottest experts from all 40 layers in VRAM and streams the PLE table lazily from NVMe. Nearly 100 tok/s on code without buying a single euro of new hardware.',
      de: 'Auf einer 8-GB-GPU (schon ab 16 GB RAM) hält Strata Compact v3 die häufigsten Experten aller 40 Layer im VRAM und liest die PLE-Tabelle nach Bedarf von der SSD. Fast 100 tok/s beim Coden, ohne einen Euro für neue Hardware auszugeben.',
    },
    command: `strata launch --family qwen4 --model Compact-v3 --context 32k --mtp on`,
    commandNotes: {
      en: 'Always verify you are on Compact v3 (15.26 GB), not outdated Compact v2. Single-stream (C=1) sweet spot.',
      de: 'Achte darauf, dass Compact v3 (15,26 GB) geladen wird, nicht das alte Compact v2. Ideal für Single-Stream (C=1).',
    },
    harnessPairing: {
      en: 'Vanilla Pi or Oh My Pi (Hashline) in single-agent mode (C=1), sandboxed in Gondolin or Docker.',
      de: 'Vanilla Pi oder Oh My Pi (Hashline) im Single-Agent-Betrieb (C=1), isoliert in Gondolin oder Docker.',
    },
  };
}

function optMistralStrata8GB(ramGb: number): StackOption {
  const is16 = ramGb <= 16;
  return {
    id: is16 ? 'mistral-strata-8gb-16ram' : 'mistral-strata-8gb-32ram',
    roleLabel: is16
      ? { en: 'Highest Intelligence on 8 GB + 16 GB RAM (Cold NVMe)', de: 'Höchste Intelligenz auf 8 GB + 16 GB RAM (kalte NVMe)' }
      : { en: '#1 Intelligence & 256K Context on 8 GB VRAM', de: '#1 Intelligenz & 256K Kontext auf 8 GB VRAM' },
    modelName: 'Mistral 5 Nano (95B-A7B)',
    modelLicense: 'Mistral 5 Open-Weight',
    quantPack: is16 ? 'Strata 0.2.44 Compact (35.5 GiB, --ram-budget-gib 12)' : 'Strata 0.2.44 GSQ-RCO-IQ2_S (31.7 GiB, DMTP5)',
    engine: ENGINES.strata,
    evidence: 'measured',
    evidenceNote: {
      en: is16
        ? 'Measured on physical 8 GB RTX 3070 Ti (--ram-budget-gib 12 for 16 GB RAM + cold NVMe streaming)'
        : 'Measured on physical 8 GB RTX 3070 Ti (68.0 tok/s even on 24 GB RAM budget · 4/4 @ 60K; IQ3_S 256K 10/10 HE)',
      de: is16
        ? 'Gemessen auf 8-GB-RTX-3070-Ti (--ram-budget-gib 12 für 16 GB RAM + kaltes NVMe-Streaming)'
        : 'Gemessen auf 8-GB-RTX-3070-Ti (68,0 tok/s selbst bei 24 GB RAM-Budget · 4/4 @ 60K; IQ3_S 256K 10/10 HE)',
    },
    decodeSpeed: is16
      ? { en: '31.9 tok/s prose · 32.2 tok/s code (cold NVMe)', de: '31,9 tok/s Prosa · 32,2 tok/s Code (kalte NVMe)' }
      : { en: '66.8 to 68.0 tok/s prose · 50.3 tok/s code', de: '66,8 bis 68,0 tok/s Prosa · 50,3 tok/s Code' },
    prefillOrTtft: is16
      ? { en: '2,379 tok/s prefill @ 32K · 60x prefix cache', de: '2.379 tok/s Einlesen @ 32K · 60x Prefix-Cache' }
      : { en: '1,742 tok/s prefill @ 32K · 48.4 tok/s @ 60K', de: '1.742 tok/s Einlesen @ 32K · 48,4 tok/s @ 60K' },
    contextCeiling: {
      en: is16 ? '64K on 16 GB RAM (128K full RAM: 4/4 @ 120K)' : '64K (IQ2_S 4/4) · 256K via IQ3_S (4/4 @ 241K!)',
      de: is16 ? '64K bei 16 GB RAM (128K ab 32 GB RAM: 4/4 @ 120K)' : '64K (IQ2_S 4/4) · 256K mit IQ3_S (4/4 @ 241K!)',
    },
    memoryBehavior: is16
      ? { en: '8 GB VRAM + 16 GB RAM + cold NVMe (0% page cache)', de: '8 GB VRAM + 16 GB RAM + kalte NVMe (0 % Page-Cache)' }
      : { en: '8 GB VRAM + 24 to 32 GB RAM (68.0 tok/s verified at 24 GB RAM budget)', de: '8 GB VRAM + 24 bis 32 GB RAM (68,0 tok/s bei 24-GB-RAM-Budget gemessen)' },
    qualityAnchor: {
      en: '96.3% HumanEval · 98.9% AIME 2024 · 10/10 8 GB HE parity',
      de: '96,3 % HumanEval · 98,9 % AIME 2024 · 10/10 8-GB-HE-Parität',
    },
    verdict: is16
      ? {
          en: 'Measured on a physical 8 GB RTX 3070 Ti with --ram-budget-gib 12 and cold NVMe streaming: Strata Compact holds 31.9 to 32.2 tok/s (2,379 tok/s prefill), 10x+ faster than dense 30B on 8 GB. Upgrading to 24 to 32 GB RAM doubles throughput to 67 to 68 tok/s with IQ2_S.',
          de: 'Gemessen auf einer 8-GB-RTX-3070-Ti mit --ram-budget-gib 12 und kaltem NVMe-Streaming: Strata Compact hält 31,9 bis 32,2 tok/s (2.379 tok/s Einlesen), über 10x schneller als 30B-Dense auf 8 GB. Mit 24 bis 32 GB RAM verdoppelt IQ2_S das Tempo auf 67 bis 68 tok/s.',
        }
      : {
          en: 'Measured on a physical 8 GB RTX 3070 Ti: Strata IQ2_S hits 66.8 to 68.0 tok/s prose and 50.3 tok/s code (15x to 20x faster than dense 30B on 8 GB). Need 256K context? Strata IQ3_S passed 4/4 needles at 241K (25.9 tok/s) and 10/10 HumanEval parity on the same 8 GB card.',
          de: 'Gemessen auf einer 8-GB-RTX-3070-Ti: Strata IQ2_S erreicht 66,8 bis 68,0 tok/s Prosa und 50,3 tok/s Code (15x bis 20x schneller als 30B-Dense auf 8 GB). Für 256K Kontext bestand Strata IQ3_S 4/4 Fakten bei 241K (25,9 tok/s) und 10/10 HumanEval auf derselben 8-GB-Karte.',
        },
    command: is16
      ? `STRATA_ENGINE_STALL_S=0 strata launch --family nemochonk --model Compact --context 64k --ram-budget-gib 12`
      : `STRATA_ENGINE_STALL_S=0 strata launch --family nemochonk --model GSQ-RCO-IQ2_S --context 64k --mtp on`,
    commandNotes: {
      en: 'STRATA_ENGINE_STALL_S=0 prevents the 90s watchdog during huge cold prefills. For 256K context on 8 GB + 32 GB+ RAM, swap to --model GSQ-RCO-IQ3_S --context 256k (measured 45.7 prose, 39.0 code, 4/4 @ 241K).',
      de: 'STRATA_ENGINE_STALL_S=0 verhindert den 90-Sekunden-Watchdog bei sehr langen Eingaben. Für 256K Kontext bei 32 GB+ RAM nimm --model GSQ-RCO-IQ3_S --context 256k (45,7 Prosa, 39,0 Code, 4/4 @ 241K gemessen).',
    },
    harnessPairing: {
      en: 'Best with C=1 single-session OpenClaw, Pi, or OpenCode. Keep parallel subagents off (Strata uses PARALLEL_MAX=1).',
      de: 'Am besten im C=1-Betrieb mit Pi, OpenCode oder OpenClaw ohne parallele Subagents (Strata nutzt PARALLEL_MAX=1).',
    },
  };
}

function optGlimmerLlama8GB(): StackOption {
  return {
    id: 'glimmer-llama-8gb',
    roleLabel: { en: 'Vision-Capable 30B Dense on 8 GB (CPU-FFN Bound)', de: 'Vision-fähiges 30B-Dense auf 8 GB (CPU-gebremst)' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'Strata GSQ-RCO-IQ2_XS (7.27 GiB VRAM + 11-layer CPU FFN)',
    engine: ENGINES.strata,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on physical 8 GB RTX 3070 Ti (64K fit, 7.27 GiB VRAM; 10 GB RTX 3080 jumps 18x to 70.4 tok/s)',
      de: 'Gemessen auf 8-GB-RTX-3070-Ti (64K Fit, 7,27 GiB VRAM; ab 10 GB RTX 3080 Sprung um 18x auf 70,4 tok/s)',
    },
    decodeSpeed: { en: '4.0 tok/s prose · 2.2 tok/s code (CPU-FFN bound)', de: '4,0 tok/s Prosa · 2,2 tok/s Code (CPU-FFN-gebremst)' },
    prefillOrTtft: { en: '10.1 tok/s prefill @ 2K (hybrid 11-layer CPU+GPU)', de: '10,1 tok/s Einlesen @ 2K (11 Layer auf CPU)' },
    contextCeiling: { en: '64K context (7.27 GiB peak VRAM)', de: '64K Kontext (7,27 GiB Peak-VRAM)' },
    memoryBehavior: { en: '7.27 GiB VRAM + 11 FFN layers on CPU (use MoE for speed!)', de: '7,27 GiB VRAM + 11 FFN-Layer auf CPU (für Tempo lieber MoE!)' },
    qualityAnchor: { en: '97.6% HumanEval · native Vision · 1.3% injection risk', de: '97,6 % HumanEval · natives Vision · 1,3 % Injection-Risiko' },
    verdict: {
      en: 'Honest 8 GB lab measurement: because dense 30B spills 11 FFN layers to CPU on an 8 GB RTX 3070 Ti, it runs at 2.2 to 4.0 tok/s. Usable for occasional private Vision/screenshot checks, but for daily coding or chat on 8 GB pick sparse MoE Qwen 4 (97 tok/s) or Mistral 5 Nano (46 to 68 tok/s).',
      de: 'Ehrlicher 8-GB-Messwert: Weil 30B-Dense auf einer 8-GB-RTX-3070-Ti 11 FFN-Layer auf die CPU auslagert, fällt das Tempo auf 2,2 bis 4,0 tok/s. Brauchbar für gelegentliche private Vision-Checks; für Alltag und Coding auf 8 GB lieber Qwen 4 (97 tok/s) oder Mistral 5 Nano (46 bis 68 tok/s) nehmen.',
    },
    command: `strata launch --family glimmer --model GSQ-RCO-IQ2_XS --context 64k --kv q8_0 --draft off --vision off`,
    commandNotes: {
      en: 'Upgrading from 8 GB to 10 GB VRAM (RTX 3080) puts 100% of weights on GPU and jumps speed 18x to 70.4 tok/s.',
      de: 'Der Sprung von 8 GB auf 10 GB VRAM (RTX 3080) legt 100 % der Gewichte ins VRAM und steigert das Tempo um das 18-Fache auf 70,4 tok/s.',
    },
    harnessPairing: {
      en: 'Occasional private Vision checks only on 8 GB; use Qwen 4 or Mistral 5 Nano for interactive Pi / OpenCode coding.',
      de: 'Auf 8 GB nur für gelegentliche Vision-Checks; für interaktives Coding mit Pi / OpenCode besser Qwen 4 oder Mistral 5 Nano nutzen.',
    },
  };
}

function optQwen4NInferMulti(vramGb: number, arch: string): StackOption {
  const is16 = vramGb >= 16;
  return {
    id: `qwen4-ninfer-multi-${vramGb}g`,
    roleLabel: { en: 'Universal Multi-Stream Worker Pool (0 Expert Spill)', de: 'Universeller Multi-Stream-Worker-Pool (0 Experten-Spill)' },
    modelName: 'Qwen 4 35B A3B',
    modelLicense: 'Apache 2.0',
    quantPack: 'OrbitQuant STQ-4.5bit (21.4 GB) + IQ4_NL disk PLE (int8 KV)',
    engine: ENGINES.ninfer,
    evidence: 'measured',
    evidenceNote: {
      en: is16
        ? 'Measured on physical 16 GB RTX 5080 (C=4x64K & C=2x128K)'
        : 'Measured on physical 12 GB RTX 3080 Ti, 4070 Ti & 5070 (32 GB RAM)',
      de: is16
        ? 'Gemessen auf echter 16-GB-RTX-5080 (C=4x64K & C=2x128K)'
        : 'Gemessen auf echter 12-GB-RTX 3080 Ti, 4070 Ti & 5070 (32 GB RAM)',
    },
    decodeSpeed: is16
      ? { en: '256.5 tok/s agg (C=4) · 222.4 agg (C=2)', de: '256,5 tok/s gesamt (C=4) · 222,4 gesamt (C=2)' }
      : { en: '121.5 to 163.4 tok/s agg (C=4)', de: '121,5 bis 163,4 tok/s gesamt (C=4)' },
    perStreamSpeed: is16
      ? { en: '67.1 tok/s per stream @ C=4', de: '67,1 tok/s pro Stream bei C=4' }
      : { en: '31.4 to 42.3 tok/s per stream @ C=4', de: '31,4 bis 42,3 tok/s pro Stream bei C=4' },
    prefillOrTtft: is16
      ? { en: '0.34s to 0.90s warm TTFT (14x to 21x cache hit)', de: '0,34 s bis 0,90 s warme TTFT (14x bis 21x Cache-Treffer)' }
      : { en: '0.80s to 1.97s warm TTFT (10x to 18x cache hit)', de: '0,80 s bis 1,97 s warme TTFT (10x bis 18x Cache-Treffer)' },
    contextCeiling: { en: '4x64K or 2x128K (262K agg, 12/12 needles)', de: '4x64K oder 2x128K (262K gesamt, 12/12 Fakten)' },
    memoryBehavior: { en: '0 expert NVMe spill in 32 GB RAM (PLE 90 to 200 MB/s)', de: '0 Experten-Spill in 32 GB RAM (PLE nur 90 bis 200 MB/s)' },
    qualityAnchor: { en: 'KL 0.033 (ties UD-Q4_K_M) · 100% 12/12 needles', de: 'KL 0,033 (auf UD-Q4_K_M-Niveau) · 100 % 12/12 Fakten' },
    verdict: {
      en: `Fits 100% inside 32 GB RAM with zero expert SSD spill and beats Strata by 2.0x to 3.1x in multi-stream. Every parallel subagent stays at ${is16 ? '67+' : '31 to 42'} tok/s on ${arch === 'blackwell' ? 'any NVIDIA gen' : 'Ampere and Ada'}.`,
      de: `Passt komplett in 32 GB RAM ohne Experten-Auslagerung auf SSD und schlägt Strata im Multi-Stream um das 2,0- bis 3,1-Fache. Jeder parallele Subagent bleibt bei ${is16 ? '67+' : '31 bis 42'} tok/s.`,
    },
    command: `ninfer-serve ~/models/Qwen4-35B-A3B-OrbitQuant-STQ-4.5bit-ninferall-v4.ninfer \\\n  --ngram-table ~/models/Qwen4-35B-A3B-ngram-table-IQ4_NL-ninfer-v3.ninfer --ngram-residency disk \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 65536 --max-concurrency 4 --kv-dtype int8 \\\n  --expert-residency host --expert-host-mib 19456 --expert-locked-mib 0 --host-cache-mib 2048`,
    commandNotes: {
      en: 'For 2 deep 128K slots instead of 4x64K, switch to --max-context 131072 --max-concurrency 2 (63 to 83 tok/s/stream on 12 GB).',
      de: 'Für 2 tiefe 128K-Slots statt 4x64K einfach --max-context 131072 --max-concurrency 2 setzen (63 bis 83 tok/s pro Stream auf 12 GB).',
    },
    harnessPairing: {
      en: 'Paperclip worker pool, OpenClaw/Hermes cron heartbeats, or OpenCode @general subagents.',
      de: 'Paperclip-Worker-Pool, OpenClaw/Hermes-Cron-Heartbeats oder OpenCode @general Subagents.',
    },
  };
}

function optQwen4BasaltBlackwell(vramGb: number, multi: boolean): StackOption {
  const is16 = vramGb >= 16;
  return {
    id: `qwen4-basalt-${vramGb}g-${multi ? 'multi' : 'single'}`,
    roleLabel: { en: 'Blackwell Raw Throughput King', de: 'Blackwell-Tempo-Sieger' },
    modelName: 'Qwen 4 35B A3B',
    modelLicense: 'Apache 2.0',
    quantPack: 'Basalt STQ-4.000bpw + native nvfp4 KV',
    engine: ENGINES.basalt,
    evidence: 'measured',
    evidenceNote: {
      en: is16
        ? 'Measured on physical 16 GB RTX 5080 (32 GB RAM, 12/12 needles)'
        : 'Measured on physical 12 GB RTX 5070 (32 GB RAM, Gen4 x16, 12/12 needles)',
      de: is16
        ? 'Gemessen auf 16-GB-RTX-5080 (32 GB RAM, 12/12 Fakten)'
        : 'Gemessen auf 12-GB-RTX-5070 (32 GB RAM, Gen4 x16, 12/12 Fakten)',
    },
    decodeSpeed: is16
      ? { en: multi ? '438.9 tok/s agg (C=4)' : '512.1 tok/s (C=1)', de: multi ? '438,9 tok/s gesamt (C=4)' : '512,1 tok/s (C=1)' }
      : { en: multi ? '316.0 tok/s agg (C=4) · 306.1 (C=2)' : '275.2 tok/s (C=1) · 306.1 (C=2)', de: multi ? '316,0 tok/s gesamt (C=4) · 306,1 (C=2)' : '275,2 tok/s (C=1) · 306,1 (C=2)' },
    perStreamSpeed: multi
      ? { en: is16 ? '162.1 tok/s per stream @ C=4' : '100.0 tok/s/stream (C=4) · 165.1/s (C=2)', de: is16 ? '162,1 tok/s pro Stream bei C=4' : '100,0 tok/s pro Stream (C=4) · 165,1/s (C=2)' }
      : undefined,
    prefillOrTtft: {
      en: is16 ? '0.35s to 0.75s warm TTFT' : '0.29s (C=2, 20x) / 0.65s (C=4, 14x) warm TTFT',
      de: is16 ? '0,35 s bis 0,75 s warme TTFT' : '0,29 s (C=2, 20x) / 0,65 s (C=4, 14x) warme TTFT',
    },
    contextCeiling: { en: '4x64K or 2x128K (262K agg, 12/12 needles)', de: '4x64K oder 2x128K (262K gesamt, 12/12 Fakten)' },
    memoryBehavior: {
      en: is16 ? 'Fits cleanly in 32 GB RAM (--resident-budget-gib 20)' : '11.2 GiB VRAM · 14 to 22 MB/s disk · fits 32 GB RAM',
      de: is16 ? 'Passt sauber in 32 GB RAM (--resident-budget-gib 20)' : '11,2 GiB VRAM · 14 bis 22 MB/s Disk · passt in 32 GB RAM',
    },
    qualityAnchor: { en: 'KL 0.063 · 100% 12/12 needles @ 206K live', de: 'KL 0,063 · 100 % 12/12 Fakten bei 206K live' },
    verdict: {
      en: 'Blackwell sm_120 Tensor Cores + native nvfp4 KV make Basalt 1.9x to 2.9x faster than NInfer on Qwen 4 (316 tok/s on 12 GB RTX 5070, 439 tok/s on 16 GB RTX 5080). Ideal for instant subagent bursts, cron automation, and Paperclip worker pools.',
      de: 'Blackwell-sm_120-Tensor-Cores plus nativer nvfp4-KV-Cache machen Basalt 1,9x bis 2,9x schneller als NInfer auf Qwen 4 (316 tok/s auf 12-GB-RTX-5070, 439 tok/s auf 16-GB-RTX-5080). Perfekt für schnelle Subagents, Automatisierung und Paperclip-Worker.',
    },
    command: `basalt serve ~/models/Qwen4-35B-A3B-STQ-4.000bpw-24GB.basalt \\\n  --host 127.0.0.1 --port 8080 \\\n  --max-context ${multi ? '65536 --max-running 4' : '131072 --max-running 2'} \\\n  --kv nvfp4 --resident-budget-gib 20`,
    commandNotes: {
      en: 'Blackwell RTX 50-series / RTX PRO Blackwell (sm_120) only. Use NInfer STQ-4.5bit if you want lower KLD (0.033 vs. 0.063).',
      de: 'Nur für Blackwell RTX-50-Serie / RTX PRO Blackwell (sm_120). Wenn du noch geringeren KLD (0,033 statt 0,063) willst, nimm NInfer STQ-4.5bit.',
    },
    harnessPairing: {
      en: 'Paperclip worker agents, Hermes subagents (--smol), or fast OpenCode triage tasks.',
      de: 'Paperclip-Worker, Hermes-Subagents oder schnelle Triage-Aufgaben in OpenCode.',
    },
  };
}

function optGlimmer10GB(): StackOption {
  return {
    id: 'glimmer-ninfer-10gb',
    roleLabel: { en: 'Best 10 GB VRAM Daily Driver (0 Disk Spill)', de: 'Bester 10-GB-VRAM-Allrounder (0 Disk-Spill)' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'GSQ-RCO-IQ2_XS (7.72 GiB GPU, sk4v4 KV)',
    engine: ENGINES.ninfer,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on physical 10 GB RTX 3080 (4/4 needle PASS @ 121K)',
      de: 'Gemessen auf echter 10-GB-RTX-3080 (4/4 Fakten bestanden bei 121K)',
    },
    decodeSpeed: { en: '70.4 tok/s @ 2K -> 54.5 tok/s @ 121K', de: '70,4 tok/s @ 2K -> 54,5 tok/s @ 121K' },
    prefillOrTtft: { en: '1,276 -> 1,080 tok/s prefill · 160x cache hit', de: '1.276 -> 1.080 tok/s Einlesen · 160x Cache-Treffer' },
    contextCeiling: { en: '128K context (2x64K for light multi-slot)', de: '128K Kontext (2x64K für 2 Slots)' },
    memoryBehavior: { en: '9.25 GiB peak VRAM · only 16 GB System RAM needed', de: '9,25 GiB Peak-VRAM · nur 16 GB System-RAM nötig' },
    qualityAnchor: { en: '97.6% HumanEval · 9/9 256K Multi-Hop · 74.1% DeepSWE ref', de: '97,6 % HumanEval · 9/9 256K Multi-Hop · 74,1 % DeepSWE Ref' },
    verdict: {
      en: '10 GB VRAM is the exact point where dense 30B Muse Glimmer 1.5 fits 100% on-GPU with 128K context. Almost flat decode speed across the entire window, zero SSD spill, and no 64 GB RAM upgrade required.',
      de: 'Ab 10 GB VRAM passt das 30B-Dense-Modell Muse Glimmer 1.5 komplett auf die GPU inklusive 128K Kontext. Nahezu konstantes Tempo über den ganzen Verlauf, null SSD-Spill und kein 64-GB-RAM-Upgrade nötig.',
    },
    command: `ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 131072 --max-concurrency 1 --kv-dtype sk4v4 \\\n  --embedding-residency host --spec none`,
    commandNotes: {
      en: 'Need 256K context on 10 GB? Switch to Strata IQ2_XS (q8_0, verified 4/4 @ 242K). For C=2 agent side-calls, set --max-context 65536 --max-concurrency 2.',
      de: 'Brauchst du 256K Kontext auf 10 GB? Dann nimm Strata IQ2_XS (q8_0, 4/4 @ 242K). Für 2 Agent-Slots setze --max-context 65536 --max-concurrency 2.',
    },
    harnessPairing: {
      en: 'Vanilla Pi or Oh My Pi (Hashline) in Gondolin micro-VM.',
      de: 'Vanilla Pi oder Oh My Pi (Hashline) in der Gondolin-Micro-VM.',
    },
  };
}

function optGlimmer12GBSingle(arch: string): StackOption {
  const isBw = arch === 'blackwell';
  return {
    id: `glimmer-12gb-single-${arch}`,
    roleLabel: { en: 'Fastest 12 GB Coding & Solo Agent (0 Disk Spill)', de: 'Schnellstes 12-GB-Coding-Setup (0 Disk-Spill)' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'GSQ-RCO-IQ2_XS + DFlash-2 (sk4v4 KV)',
    engine: ENGINES.ninfer,
    evidence: 'measured',
    evidenceNote: {
      en: isBw
        ? 'Measured on physical 12 GB RTX 5070 (147.1 code · 100.4 @ 242K · 162x cache · 4/4 PASS)'
        : 'Measured on physical 12 GB RTX 3080 Ti (152.8 code · 96.0 @ 242K · 4/4 PASS) & RTX 4070 Ti',
      de: isBw
        ? 'Gemessen auf 12-GB-RTX-5070 (147,1 Code · 100,4 @ 242K · 162x Cache · 4/4 bestanden)'
        : 'Gemessen auf 12-GB-RTX-3080-Ti (152,8 Code · 96,0 @ 242K · 4/4 bestanden) & RTX 4070 Ti',
    },
    decodeSpeed: isBw
      ? { en: '147.1 tok/s code · 100.4 tok/s @ 242K', de: '147,1 tok/s Code · 100,4 tok/s @ 242K' }
      : { en: '152.8 tok/s code · 96.0 tok/s @ 242K', de: '152,8 tok/s Code · 96,0 tok/s @ 242K' },
    prefillOrTtft: isBw
      ? { en: '1,347 tok/s prefill · 0.32s warm TTFT (162x cache)', de: '1.347 tok/s Einlesen · 0,32 s warme TTFT (162x Cache)' }
      : { en: '1,057 tok/s prefill · 0.27s to 0.39s warm TTFT', de: '1.057 tok/s Einlesen · 0,27 s bis 0,39 s warme TTFT' },
    contextCeiling: { en: '256K context (4/4 needle @ 241K to 242K)', de: '256K Kontext (4/4 Fakten @ 241K bis 242K)' },
    memoryBehavior: { en: '11.3 to 11.4 GiB VRAM · 0 MB/s disk · 16 GB RAM enough', de: '11,3 bis 11,4 GiB VRAM · 0 MB/s Disk · 16 GB RAM reichen' },
    qualityAnchor: { en: '97.6% HumanEval · 74.1% DeepSWE ref · 1.3% injection', de: '97,6 % HumanEval · 74,1 % DeepSWE Ref · 1,3 % Injection-Risiko' },
    verdict: {
      en: '100% VRAM-resident dense 30B with DFlash-2 drafting, 68% leaner output tokens than Qwen 4, and 5x lower prompt-injection risk. Beats Strata by 4.9x to 8.7x at 242K depth and dodges the 64 GB RAM tax completely.',
      de: 'Komplett im VRAM liegendes 30B-Dense-Modell mit DFlash-2, 68 % weniger Output-Tokens als Qwen 4 und 5x geringerem Prompt-Injection-Risiko. Schlägt Strata bei 242K Tiefe um 4,9x bis 8,7x und spart das 64-GB-RAM-Upgrade komplett.',
    },
    command: `ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 262144 --kv-dtype sk4v4 --max-concurrency 1 \\\n  --embedding-residency host --spec dflash2`,
    commandNotes: {
      en: isBw
        ? 'Need 512K solo context & 99.4% HE on 12 GB Blackwell? Basalt STQ 3.00 (--spec 0 --kv int8 --kv-resident auto) fits 512K in 11.30 GiB VRAM (2,829 tok/s prefill, 4/4 @ 482K).'
        : 'Want higher quality (98.2% HE) at the cost of DFlash-2? Switch to GSQ-RCO-IQ3_XXS with --spec none (52 to 68 tok/s up to 256K).',
      de: isBw
        ? 'Brauchst du 512K Solo-Kontext & 99,4 % HE auf 12 GB Blackwell? Basalt STQ 3.00 (--spec 0 --kv int8 --kv-resident auto) passt mit 512K in 11,30 GiB VRAM (2.829 tok/s Prefill, 4/4 @ 482K).'
        : 'Für maximale Qualität (98,2 % HE) ohne DFlash-2 einfach auf GSQ-RCO-IQ3_XXS mit --spec none wechseln (52 bis 68 tok/s bis 256K).',
    },
    harnessPairing: {
      en: 'Vanilla Pi or Oh My Pi (Hashline) + Gondolin micro-VM. For C=2 /advisor mode, keep concurrency=2 at 64K.',
      de: 'Vanilla Pi oder Oh My Pi (Hashline) + Gondolin Micro-VM. Für /advisor (C=2) einfach --max-concurrency 2 --max-context 65536 setzen.',
    },
  };
}

function optGlimmer12GBMultiC4(): StackOption {
  return {
    id: 'glimmer-12gb-multi-c4',
    roleLabel: { en: '#1 12 GB Multi-Agent Coding Stack (3.9x Dense Scaling)', de: '#1 12-GB-Multi-Agent-Coding-Stack (3,9x Dense-Skalierung)' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'GSQ-RCO-IQ3_XXS (sk4v4 KV, --spec none)',
    engine: ENGINES.ninfer,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on real 12 GB RTX 3080 Ti, 4070 Ti & 5070 (0 MB/s disk)',
      de: 'Gemessen auf echten 12-GB-Karten (RTX 3080 Ti, 4070 Ti & 5070, 0 MB/s Disk)',
    },
    decodeSpeed: { en: '120.8 to 165.3 tok/s agg (C=4)', de: '120,8 bis 165,3 tok/s gesamt (C=4)' },
    perStreamSpeed: { en: '31.2 to 42.8 tok/s per stream (zero slowdown!)', de: '31,2 bis 42,8 tok/s pro Stream (kaum Tempoverlust!)' },
    prefillOrTtft: { en: '0.42s to 0.53s warm TTFT (62x to 77x cache hit)', de: '0,42 s bis 0,53 s warme TTFT (62x bis 77x Cache-Treffer)' },
    contextCeiling: { en: '4x32K (128K agg) or 2x96K (192K agg, 12/12 needles)', de: '4x32K (128K gesamt) oder 2x96K (192K gesamt, 12/12 Fakten)' },
    memoryBehavior: { en: '11.3 to 11.4 GiB VRAM · 0 MB/s disk · 16 GB RAM enough', de: '11,3 bis 11,4 GiB VRAM · 0 MB/s Disk · 16 GB RAM reichen' },
    qualityAnchor: { en: '98.2% HumanEval · 93.3% AIME · 99.7% BF16 recovery', de: '98,2 % HumanEval · 93,3 % AIME · 99,7 % BF16-Erhalt' },
    verdict: {
      en: 'Flips the common myth that 12 GB GPUs die on parallel subagents. Because dense weights stay 100% in VRAM, batching 4 agents reads the model once for all 4 streams (42 -> 163 tok/s on RTX 4070 Ti, 3.87x scaling) with 0 MB/s disk spill.',
      de: 'Widerlegt den Mythos, dass 12-GB-GPUs bei parallelen Subagents einbrechen. Weil alle Dense-Gewichte komplett im VRAM bleiben, liest die GPU sie einmal für alle 4 Streams (42 -> 163 tok/s auf RTX 4070 Ti, Faktor 3,87) bei 0 MB/s Disk-Spill.',
    },
    command: `ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 32768 --max-concurrency 4 --kv-dtype sk4v4 \\\n  --embedding-residency host --host-cache-mib 4096 --spec none`,
    commandNotes: {
      en: 'For 2 deeper coding sessions (2x96K = 192K agg), change to --max-context 98304 --max-concurrency 2 (75 to 100 tok/s agg).',
      de: 'Für 2 tiefere Sessions (2x96K = 192K gesamt) einfach auf --max-context 98304 --max-concurrency 2 umstellen (75 bis 100 tok/s gesamt).',
    },
    harnessPairing: {
      en: 'Pi or Oh My Pi git-worktree subagents (4x32K is plenty with <1.5K Turn-1 prompts and 66K lean output).',
      de: 'Pi oder Oh My Pi mit Git-Worktree-Subagents (4x32K reichen locker dank <1,5K System-Prompt und schlanker Antworten).',
    },
  };
}

function optGlimmer12GBMultiC2(): StackOption {
  return {
    id: 'glimmer-12gb-multi-c2',
    roleLabel: { en: 'Fastest C=2 Agent + /advisor Stack on 12 GB', de: 'Schnellster C=2-Agent + /advisor-Stack auf 12 GB' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'GSQ-RCO-IQ2_XS + DFlash-2 (sk4v4 KV)',
    engine: ENGINES.ninfer,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on real 12 GB RTX 3080 Ti, 4070 Ti & 5070 (6/6 needles)',
      de: 'Gemessen auf echten 12-GB-Karten (RTX 3080 Ti, 4070 Ti & 5070, 6/6 Fakten)',
    },
    decodeSpeed: { en: '122.2 to 149.0 tok/s agg (C=2)', de: '122,2 bis 149,0 tok/s gesamt (C=2)' },
    perStreamSpeed: { en: '65.8 to 79.0 tok/s per stream', de: '65,8 bis 79,0 tok/s pro Stream' },
    prefillOrTtft: { en: '0.27s to 0.39s warm TTFT (89x to 120x cache hit)', de: '0,27 s bis 0,39 s warme TTFT (89x bis 120x Cache-Treffer)' },
    contextCeiling: { en: '2x64K (128K agg; C=4 OOMs on real 12 GB)', de: '2x64K (128K gesamt; C=4 OOM auf echten 12 GB)' },
    memoryBehavior: { en: '11.4 GiB VRAM · 0 MB/s disk · 16 GB RAM enough', de: '11,4 GiB VRAM · 0 MB/s Disk · 16 GB RAM reichen' },
    qualityAnchor: { en: '97.6% HumanEval · 9/9 Multi-Hop · 1.3% injection', de: '97,6 % HumanEval · 9/9 Multi-Hop · 1,3 % Injection-Risiko' },
    verdict: {
      en: '1.4x to 1.8x faster than IQ3_XXS when you run a main coding agent plus a second reviewer/side-call slot (C=2). Drops warm TTFT to ~0.3 seconds with zero disk activity.',
      de: '1,4x bis 1,8x schneller als IQ3_XXS, wenn dein Coding-Agent plus ein zweiter Slot (/advisor oder Nebenanfragen) läuft. Warme Antworten starten in ~0,3 Sekunden bei null Disk-Aktivität.',
    },
    command: `ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 65536 --max-concurrency 2 --kv-dtype sk4v4 \\\n  --embedding-residency host --host-cache-mib 4096 --spec dflash2`,
    commandNotes: {
      en: 'Keep concurrency at 2 on real 12 GB cards (DFlash-2 + 4 slots exceeds 12,288 MiB). For C=4, switch to IQ3_XXS --spec none.',
      de: 'Auf echten 12-GB-Karten bei concurrency 2 bleiben (DFlash-2 + 4 Slots sprengen 12.288 MiB). Für C=4 auf IQ3_XXS --spec none wechseln.',
    },
    harnessPairing: {
      en: 'Oh My Pi (--model + /advisor reviewer) or Pi + side-request memory helper inside Gondolin.',
      de: 'Oh My Pi (Haupt-Agent + /advisor) oder Pi mit Neben-Slot in Gondolin.',
    },
  };
}

function optMistral12GBMulti(ramGb: number, pcieGen: string): StackOption {
  const has64 = ramGb >= 64;
  const isGen3 = pcieGen === 'gen3' && !has64;
  return {
    id: `mistral-12gb-multi-${has64 ? '64ram' : isGen3 ? 'gen3' : '32ram'}`,
    roleLabel: has64
      ? { en: '64 GB RAM Unlock: 524K Multi-Agent Powerhouse', de: '64-GB-RAM-Unlock: 524K Multi-Agent-Kraftpaket' }
      : { en: '#1 Always-On Long-Context Multi-Agent (4x128K = 524K)', de: '#1 Always-On-Agent mit Mega-Kontext (4x128K = 524K)' },
    modelName: 'Mistral 5 Nano (95B-A7B)',
    modelLicense: 'Mistral 5 Open-Weight',
    quantPack: 'OrbitQuant STQ-2.5bit (35.6 GB, native FP8 KV)',
    engine: ENGINES.ninfer,
    evidence: has64 ? 'architecture_fit' : 'measured',
    evidenceNote: {
      en: has64
        ? 'Zero-spill fit on 12 GB + 64 GB RAM (physical 12 GB + 32 GB measured 95.3 tok/s; physical 16 GB + 64 GB measured 230.5 tok/s)'
        : isGen3
          ? 'Measured on physical 12 GB RTX 5070 Gen3 x16 + 32 GB RAM'
          : 'Measured on physical 12 GB RTX 3080 Ti, 4070 Ti & Gen5 5070 + 32 GB RAM',
      de: has64
        ? 'Zero-Spill-Fit auf 12 GB + 64 GB RAM (echte 12 GB + 32 GB gemessen 95,3 tok/s; echte 16 GB + 64 GB gemessen 230,5 tok/s)'
        : isGen3
          ? 'Gemessen auf echter 12-GB-RTX-5070 (PCIe Gen3 x16 + 32 GB RAM)'
          : 'Gemessen auf echten 12-GB-Karten (RTX 3080 Ti, 4070 Ti & Gen5 5070 + 32 GB RAM)',
    },
    decodeSpeed: has64
      ? { en: '~140 to 170 tok/s agg (C=4) · ~110+ agg (C=2)', de: '~140 bis 170 tok/s gesamt (C=4) · ~110+ gesamt (C=2)' }
      : isGen3
        ? { en: '61.8 tok/s agg (C=4) · 51.8 agg (C=2)', de: '61,8 tok/s gesamt (C=4) · 51,8 gesamt (C=2)' }
        : { en: '89.5 to 95.3 tok/s agg (C=4) · 75.7 agg (C=2)', de: '89,5 bis 95,3 tok/s gesamt (C=4) · 75,7 gesamt (C=2)' },
    perStreamSpeed: has64
      ? { en: '~35 to 43 tok/s/stream (C=4) · ~55+/s (C=2)', de: '~35 bis 43 tok/s pro Stream (C=4) · ~55+/s (C=2)' }
      : isGen3
        ? { en: '15.9 tok/s/stream (C=4) · 26.2/s (C=2)', de: '15,9 tok/s pro Stream (C=4) · 26,2/s (C=2)' }
        : { en: '22.6 to 24.1 tok/s/stream (C=4) · 38.4/s (C=2)', de: '22,6 bis 24,1 tok/s pro Stream (C=4) · 38,4/s (C=2)' },
    prefillOrTtft: has64
      ? { en: '~1.4s (C=2) / ~2.9s (C=4) warm TTFT', de: '~1,4 s (C=2) / ~2,9 s (C=4) warme TTFT' }
      : { en: '2.58s (C=2) / 5.64s (C=4) warm TTFT', de: '2,58 s (C=2) / 5,64 s (C=4) warme TTFT' },
    contextCeiling: { en: '4x128K or 2x256K (524K agg, 12/12 needles @ 415K)', de: '4x128K oder 2x256K (524K gesamt, 12/12 Fakten @ 415K)' },
    memoryBehavior: has64
      ? { en: '0.0 MB/s disk spill (100% VRAM + RAM resident)', de: '0,0 MB/s Disk-Spill (100 % in VRAM + RAM)' }
      : { en: 'Light 0.2 to 0.7 GB/s NVMe spill in 32 GB RAM', de: 'Leichter 0,2 bis 0,7 GB/s NVMe-Spill bei 32 GB RAM' },
    qualityAnchor: { en: 'KL 0.018 code / 0.008 reasoning (beats larger IQ3_XXS)', de: 'KL 0,018 Code / 0,008 Reasoning (besser als größeres IQ3_XXS)' },
    verdict: has64
      ? {
          en: 'With 64 GB RAM, STQ-2.5bit fits completely in memory with zero SSD spill and delivers 41 tok/s per stream across 4 simultaneous 128K threads on a regular 12 GB gaming GPU.',
          de: 'Mit 64 GB RAM passt STQ-2.5bit ohne jeden SSD-Spill in den Speicher und liefert 41 tok/s pro Stream über 4 gleichzeitige 128K-Threads auf einer ganz normalen 12-GB-Gaming-GPU.',
        }
      : {
          en: 'The only 12 GB + 32 GB RAM stack that holds 4 simultaneous 128K personal-agent threads (524K live tokens in ~2.5 GiB FP8 KV) above reading speed at 23 to 24 tok/s per stream.',
          de: 'Der einzige Stack für 12 GB VRAM + 32 GB RAM, der 4 gleichzeitige 128K-Threads (524K Live-Tokens in ~2,5 GiB FP8-KV) mit 23 bis 24 tok/s pro Stream über Lesegeschwindigkeit hält.',
        },
    command: `ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 131072 --max-concurrency 4 --kv-dtype fp8 \\\n  --expert-residency host --expert-host-mib ${has64 ? '40960' : '20480'} --expert-locked-mib 0 --host-cache-mib 1536`,
    commandNotes: {
      en: has64
        ? 'With 64 GB RAM you can also run 100% lossless MXFP4 completely in RAM with 0 MB/s disk spill.'
        : 'For 2x256K threads instead of 4x128K, change to --max-context 262144 --max-concurrency 2 (37 to 38 tok/s/stream).',
      de: has64
        ? 'Mit 64 GB RAM läuft sogar 100 % verlustfreies MXFP4 komplett im RAM bei 0 MB/s Disk-Spill.'
        : 'Für 2x256K-Threads statt 4x128K einfach auf --max-context 262144 --max-concurrency 2 umstellen (37 bis 38 tok/s pro Stream).',
    },
    harnessPairing: {
      en: 'Hermes Agent (40+ tools + FTS5 recall + parallel subagents) or OpenClaw wrapped in NemoClaw / OpenShell.',
      de: 'Hermes Agent (40+ Tools + FTS5-Suche + parallele Subagents) oder OpenClaw in NemoClaw / OpenShell.',
    },
  };
}

function optMistral12GBSingle(ramGb: number, _arch: string): StackOption {
  const is16 = ramGb <= 16;
  const has64 = ramGb >= 64;
  if (has64) {
    return {
      id: 'mistral-12gb-single-ninfer-64',
      roleLabel: { en: '100% Lossless MXFP4 256K on 12 GB + 64 GB RAM', de: '100 % verlustfreies MXFP4 (256K) auf 12 GB + 64 GB RAM' },
      modelName: 'Mistral 5 Nano (95B-A7B)',
      modelLicense: 'Mistral 5 Open-Weight',
      quantPack: 'Native MXFP4 (lossless, 61.1 GB, FP8 KV)',
      engine: ENGINES.ninfer,
      evidence: 'measured',
      evidenceNote: {
        en: 'Measured on physical 12 GB RTX 3060 + 64 GB RAM (4/4 PASS @ 241K · 30 tok/s even on cold NVMe)',
        de: 'Gemessen auf 12-GB-RTX-3060 + 64 GB RAM (4/4 bestanden @ 241K · 30 tok/s sogar von kalter NVMe)',
      },
      decodeSpeed: { en: '43.4 -> 35.2 tok/s lossless (256K)', de: '43,4 -> 35,2 tok/s verlustfrei (256K)' },
      prefillOrTtft: { en: '1,419 tok/s prefill @ 32K · 44x prefix cache', de: '1.419 tok/s Einlesen @ 32K · 44x Prefix-Cache' },
      contextCeiling: { en: '256K context (4/4 needle PASS @ 241K)', de: '256K Kontext (4/4 Fakten bestanden @ 241K)' },
      memoryBehavior: { en: '100% RAM + VRAM resident (0 MB/s NVMe spill)', de: '100 % in RAM + VRAM (0 MB/s NVMe-Spill)' },
      qualityAnchor: { en: 'KL 0.0000 (bit-exact) · 97.6% HE · 97.8% AIME', de: 'KL 0,0000 (bitgenau) · 97,6 % HE · 97,8 % AIME' },
      verdict: {
        en: 'Measured on a physical 12 GB RTX 3060 + 64 GB RAM: the full lossless MXFP4 model stays 100% in memory with zero SSD spill, holding 43.4 to 35.2 tok/s all the way to 241K (4/4 needles). Faster 12 GB cards (4070 Ti / 5070) scale higher still.',
        de: 'Gemessen auf einer 12-GB-RTX-3060 + 64 GB RAM: Das komplette verlustfreie MXFP4-Modell bleibt ohne SSD-Spill im Speicher und hält 43,4 bis 35,2 tok/s bis 241K (4/4 Fakten). Schnellere 12-GB-Karten (4070 Ti / 5070) legen noch deutlich drauf.',
      },
      command: `ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-Preview-MXFP4-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 262144 --max-concurrency 1 --kv-dtype fp8`,
      commandNotes: {
        en: 'Want faster C=1 burst (61 to 71 tok/s) at 64K? Use Strata IQ2_S. For multi-stream C=4 on 64 GB RAM, switch to NInfer STQ-2.5bit (--max-concurrency 4).',
        de: 'Für schnelleres C=1-Tempo (61 bis 71 tok/s) bei 64K nimm Strata IQ2_S. Für Multi-Stream C=4 ab 64 GB RAM wechsle zu NInfer STQ-2.5bit (--max-concurrency 4).',
      },
      harnessPairing: {
        en: 'Pi, OpenCode, or single-session OpenClaw / Hermes inside OpenShell.',
        de: 'Pi, OpenCode oder Single-Session OpenClaw / Hermes in OpenShell.',
      },
    };
  }
  return {
    id: `mistral-12gb-single-strata-${is16 ? '16' : '32'}`,
    roleLabel: is16
      ? { en: '12 GB + 16 GB RAM Cold-NVMe Winner', de: '12 GB + 16 GB RAM Cold-NVMe-Sieger' }
      : { en: 'Fastest Single-Stream Mistral 5 Nano on 12 GB + 32 GB RAM', de: 'Schnellstes Single-Stream Mistral 5 Nano auf 12 GB + 32 GB RAM' },
    modelName: 'Mistral 5 Nano (95B-A7B)',
    modelLicense: 'Mistral 5 Open-Weight',
    quantPack: is16 ? 'Strata 0.2.44 GSQ-RCO-IQ3_S (37.2 GiB, --ram-budget-gib 12)' : 'Strata 0.2.44 GSQ-RCO-IQ2_S (31.7 GiB, DMTP5)',
    engine: ENGINES.strata,
    evidence: 'measured',
    evidenceNote: {
      en: is16
        ? 'Measured on physical 12 GB RTX 5070 (--ram-budget-gib 12 for 16 GB RAM + cold NVMe, 64x cache)'
        : 'Measured on physical 12 GB RTX 5070 + 32 GB RAM (71.3 @ 2K · 4/4 PASS @ 60K)',
      de: is16
        ? 'Gemessen auf 12-GB-RTX-5070 (--ram-budget-gib 12 für 16 GB RAM + kalte NVMe, 64x Cache)'
        : 'Gemessen auf 12-GB-RTX-5070 + 32 GB RAM (71,3 @ 2K · 4/4 bestanden @ 60K)',
    },
    decodeSpeed: is16
      ? { en: '49.6 tok/s prose · 43.0 tok/s code (cold NVMe)', de: '49,6 tok/s Prosa · 43,0 tok/s Code (kalte NVMe)' }
      : { en: '71.3 tok/s @ 2K · 60.8 prose · 52.4 code', de: '71,3 tok/s @ 2K · 60,8 Prosa · 52,4 Code' },
    prefillOrTtft: is16
      ? { en: '2,075 tok/s prefill @ 32K · 0.23s warm TTFT (64x)', de: '2.075 tok/s Einlesen @ 32K · 0,23 s warme TTFT (64x)' }
      : { en: '2,259 tok/s prefill @ 32K · 55.8 tok/s @ 60K', de: '2.259 tok/s Einlesen @ 32K · 55,8 tok/s @ 60K' },
    contextCeiling: { en: '64K context (4/4 needle PASS @ 60K)', de: '64K Kontext (4/4 Fakten bestanden @ 60K)' },
    memoryBehavior: is16
      ? { en: '12 GB VRAM + 16 GB RAM + Gen4 NVMe (cold verified)', de: '12 GB VRAM + 16 GB RAM + Gen4-NVMe (kalt verifiziert)' }
      : { en: '12 GB VRAM + 32 GB RAM (zero swap)', de: '12 GB VRAM + 32 GB RAM (kein Swap)' },
    qualityAnchor: { en: '96.3 to 97.0% HumanEval · 97.8 to 98.9% AIME 2024', de: '96,3 bis 97,0 % HumanEval · 97,8 bis 98,9 % AIME 2024' },
    verdict: is16
      ? {
          en: 'Measured on a physical 12 GB RTX 5070 with a strict 16 GB RAM budget: Strata IQ3_S streams overflow experts from NVMe at 49.6 tok/s prose and 43.0 tok/s code without choking the OS.',
          de: 'Gemessen auf einer 12-GB-RTX-5070 mit strengem 16-GB-RAM-Budget: Strata IQ3_S streamt kalte Experten von der NVMe mit 49,6 tok/s Prosa und 43,0 tok/s Code, ohne das System auszubremsen.',
        }
      : {
          en: 'Measured on a physical 12 GB RTX 5070 + 32 GB RAM: Strata IQ2_S delivers 60.8 to 71.3 tok/s in solo sessions with 4/4 recall at 60K. Switch to NInfer STQ-2.5bit for 128K to 524K multi-agent threads.',
          de: 'Gemessen auf einer 12-GB-RTX-5070 + 32 GB RAM: Strata IQ2_S liefert 60,8 bis 71,3 tok/s im Einzelbetrieb bei 4/4 Fakten bis 60K. Für 128K bis 524K oder parallele Subagents wechsle zu NInfer STQ-2.5bit.',
        },
    command: is16
      ? `STRATA_ENGINE_STALL_S=0 strata launch --family nemochonk --model GSQ-RCO-IQ3_S --context 64k --ram-budget-gib 12 --mtp on`
      : `STRATA_ENGINE_STALL_S=0 strata launch --family nemochonk --model GSQ-RCO-IQ2_S --context 64k --mtp on`,
    commandNotes: {
      en: 'Need 128K to 256K+ context or concurrent subagents on 12 GB? Use NInfer STQ-2.5bit (524K agg, 12/12 needles). Strata Compact hit staging OOM at 120K on 12 GB.',
      de: 'Für 128K bis 256K+ Kontext oder parallele Subagents auf 12 GB nimm NInfer STQ-2.5bit (524K gesamt, 12/12 Fakten). Strata Compact lief auf 12 GB bei 120K ins Staging-OOM.',
    },
    harnessPairing: {
      en: 'Solo Pi / OpenCode / document analysis (no parallel subagents under Strata).',
      de: 'Solo-Pi, OpenCode oder Dokumentenanalyse (unter Strata ohne parallele Subagents).',
    },
  };
}

function optGlimmer16GBBasalt(multi: boolean): StackOption {
  return {
    id: `glimmer-16gb-basalt-${multi ? 'multi' : 'single'}`,
    roleLabel: multi
      ? { en: 'Max Quality (99.4% HE) + 524K Multi-Stream on 16 GB', de: 'Höchste Qualität (99,4 % HE) + 524K Multi-Stream auf 16 GB' }
      : { en: '#1 16 GB Blackwell Coding & Vision King (407 tok/s, 512K)', de: '#1 16-GB-Blackwell Coding- & Vision-Sieger (407 tok/s, 512K)' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'Basalt STQ 3.00bpw-Attn3.50 (9.75 GiB GPU, int8 KV)',
    engine: ENGINES.basalt,
    evidence: 'measured',
    evidenceNote: {
      en: multi
        ? 'Measured on physical 16 GB RTX 5080 (4x128K = 524K agg, 12/12 needles)'
        : 'Measured on physical 16 GB RTX 5080 (406.7 code · 137.3 @ 482K · 4/4 PASS · 99.4% HE)',
      de: multi
        ? 'Gemessen auf 16-GB-RTX-5080 (4x128K = 524K gesamt, 12/12 Fakten)'
        : 'Gemessen auf 16-GB-RTX-5080 (406,7 Code · 137,3 @ 482K · 4/4 bestanden · 99,4 % HE)',
    },
    decodeSpeed: multi
      ? { en: '199.1 tok/s agg (C=4) · 122.0 agg (C=2)', de: '199,1 tok/s gesamt (C=4) · 122,0 gesamt (C=2)' }
      : { en: '406.7 tok/s code · 139.2 prose · 137.3 @ 482K!', de: '406,7 tok/s Code · 139,2 Prosa · 137,3 @ 482K!' },
    perStreamSpeed: multi
      ? { en: '54.6 tok/s/stream (C=4) · 64.0/s (C=2)', de: '54,6 tok/s pro Stream (C=4) · 64,0/s (C=2)' }
      : undefined,
    prefillOrTtft: multi
      ? { en: '0.28s to 0.46s warm TTFT (46x cache hit)', de: '0,28 s bis 0,46 s warme TTFT (46x Cache-Treffer)' }
      : { en: '4,084 tok/s prefill @ 2K · 0.24s warm TTFT (84x)', de: '4.084 tok/s Einlesen @ 2K · 0,24 s warme TTFT (84x)' },
    contextCeiling: multi
      ? { en: '4x128K or 2x256K (524K agg int8 KV!)', de: '4x128K oder 2x256K (524K gesamt int8-KV!)' }
      : { en: '512K context (4/4 needle PASS @ 482K)', de: '512K Kontext (4/4 Fakten bestanden @ 482K)' },
    memoryBehavior: { en: '15.0 GiB VRAM · 0 MB/s disk · 16 GB RAM enough', de: '15,0 GiB VRAM · 0 MB/s Disk · 16 GB RAM reichen' },
    qualityAnchor: { en: '99.4% HumanEval (163/164) · 93.3% AIME · 9/9 Multi-Hop', de: '99,4 % HumanEval (163/164) · 93,3 % AIME · 9/9 Multi-Hop' },
    verdict: {
      en: '16 GB VRAM blows the ceiling off dense 30B: you get our highest Track A accuracy (99.4% HumanEval), 512K to 524K native int8 KV, zero disk spill, and headroom for the ViT-G/14 vision encoder.',
      de: '16 GB VRAM sprengen den Deckel beim 30B-Dense-Modell: höchste gemessene Code-Qualität (99,4 % HumanEval), 512K bis 524K nativer int8-KV-Cache, null Disk-Spill und genug Platz für den ViT-G/14-Vision-Encoder.',
    },
    command: multi
      ? `basalt serve ~/models/Muse-Glimmer-1.5-30B-STQ-3.00bpw-Attn3.50.basalt \\\n  --host 127.0.0.1 --port 8080 --max-context 131072 --max-running 4 \\\n  --kv int8 --kv-resident auto --spec 0`
      : `basalt serve ~/models/Muse-Glimmer-1.5-30B-STQ-3.00bpw-Attn3.50.basalt \\\n  --host 127.0.0.1 --port 8080 --max-context 524288 \\\n  --kv int8 --kv-resident auto --spec 16`,
    commandNotes: {
      en: 'Blackwell sm_120 only. On Basalt, --spec 16 stays net-positive (+57% to +471%) all the way to 1M tokens in C=1.',
      de: 'Nur für Blackwell (sm_120). Bei Basalt bleibt --spec 16 im C=1-Betrieb bis 1M Tokens durchgehend im Plus (+57 % bis +471 %).',
    },
    harnessPairing: {
      en: 'Oh My Pi (Hashline + LSP/DAP + worktrees), OpenCode, or Open Instinct + browser-use (vision ready).',
      de: 'Oh My Pi (Hashline + LSP/DAP + Worktrees), OpenCode oder Open Instinct + browser-use (Vision-fähig).',
    },
  };
}

function optGlimmer16GBNInferMulti(): StackOption {
  return {
    id: 'glimmer-16gb-ninfer-multi',
    roleLabel: { en: '#1 Fastest C=4 Coding Agents on 16 GB (311 tok/s!)', de: '#1 Schnellste C=4-Coding-Agenten auf 16 GB (311 tok/s!)' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'GSQ-RCO-IQ2_XS + DFlash-2 (sk4v4 KV)',
    engine: ENGINES.ninfer,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on native 16 GB RTX 5080 (4x64K = 262K agg, 12/12 needles)',
      de: 'Gemessen auf nativer 16-GB-RTX-5080 (4x64K = 262K gesamt, 12/12 Fakten)',
    },
    decodeSpeed: { en: '311.1 tok/s agg (C=4) · 221.4 agg (C=2)', de: '311,1 tok/s gesamt (C=4) · 221,4 gesamt (C=2)' },
    perStreamSpeed: { en: '89.9 tok/s per stream @ C=4 · 121.7/s @ C=2', de: '89,9 tok/s pro Stream @ C=4 · 121,7/s @ C=2' },
    prefillOrTtft: { en: '0.20s to 0.30s warm TTFT (124.8x cache hit!)', de: '0,20 s bis 0,30 s warme TTFT (124,8x Cache-Treffer!)' },
    contextCeiling: { en: '4x64K or 2x128K (262K agg, 12/12 needles)', de: '4x64K oder 2x128K (262K gesamt, 12/12 Fakten)' },
    memoryBehavior: { en: '14.5 GiB VRAM · 0 MB/s disk · works on Ampere/Ada/Blackwell', de: '14,5 GiB VRAM · 0 MB/s Disk · läuft auf Ampere/Ada/Blackwell' },
    qualityAnchor: { en: '97.6% HumanEval · 12/12 needles @ 206K · 1.3% injection', de: '97,6 % HumanEval · 12/12 Fakten @ 206K · 1,3 % Injection-Risiko' },
    verdict: {
      en: 'Unlocks DFlash-2 across 4 simultaneous 64K coding agents on 16 GB VRAM: nearly 90 tok/s per stream with 0.30s warm turn-around and zero disk spill. Works across Ada, Ampere, and Blackwell.',
      de: 'Schaltet DFlash-2 für 4 gleichzeitige 64K-Coding-Agenten auf 16 GB VRAM frei: knapp 90 tok/s pro Stream bei 0,30 s Antwortstart und null Disk-Spill. Läuft auf Ada, Ampere und Blackwell.',
    },
    command: `ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 65536 --max-concurrency 4 --kv-dtype sk4v4 \\\n  --embedding-residency host --spec dflash2`,
    commandNotes: {
      en: 'Want higher weight precision on Ada/Ampere 16 GB? Swap to GSQ-RCO-IQ3_XXS with --spec none (229 tok/s agg C=4 on 5080, or flat 136 tok/s up to 483K in C=1).',
      de: 'Für höhere Gewichts-Präzision auf 16 GB nimm GSQ-RCO-IQ3_XXS mit --spec none (229 tok/s gesamt im C=4 auf 5080, oder konstante 136 tok/s bis 483K im C=1).',
    },
    harnessPairing: {
      en: 'Pi or Oh My Pi parallel git-worktree subagents + /advisor inside Gondolin or OpenShell.',
      de: 'Pi oder Oh My Pi mit parallelen Git-Worktree-Subagents + /advisor in Gondolin oder OpenShell.',
    },
  };
}

function optGlimmer16GBEmberSingle(): StackOption {
  return {
    id: 'glimmer-16gb-ember-c1',
    roleLabel: { en: 'Strict C=1 EXL3 High-Precision Speed Option', de: 'Strenge C=1 EXL3-Speed-Option (hohe Präzision)' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'Ember EXL3 4.06 bpw (12.85 GiB) + DFlash-2',
    engine: ENGINES.ember,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on native Linux 16 GB RTX 5070 Ti (3/3 PASS @ 219K)',
      de: 'Gemessen auf nativem Linux (16 GB RTX 5070 Ti, 3/3 bestanden @ 219K)',
    },
    decodeSpeed: { en: '208 to 257 tok/s · 186.4 tok/s @ 219K!', de: '208 bis 257 tok/s · 186,4 tok/s @ 219K!' },
    prefillOrTtft: { en: '0.25s to 0.28s Turn-2 TTFT (37x to 42x cache hit)', de: '0,25 s bis 0,28 s Turn-2 TTFT (37x bis 42x Cache-Treffer)' },
    contextCeiling: { en: '256K context (STRICTLY C=1 single slot only)', de: '256K Kontext (STRENG nur C=1 Single-Slot)' },
    memoryBehavior: { en: '15.10 GiB VRAM (will not fit 12 GB cards)', de: '15,10 GiB VRAM (passt nicht auf 12-GB-Karten)' },
    qualityAnchor: { en: 'KL 0.0265 (4.06 bpw EXL3) · 3/3 needle @ 219K', de: 'KL 0,0265 (4,06 bpw EXL3) · 3/3 Fakten @ 219K' },
    verdict: {
      en: 'Phenomenal strictly for solo C=1 sessions on 16 GB Blackwell: keeps 186 tok/s even at 219K depth at 4.06 bpw precision. Disqualified if you ever run concurrent threads or background side-calls.',
      de: 'Herausragend für striktes C=1 auf 16 GB Blackwell: hält selbst bei 219K Tiefe noch 186 tok/s bei 4,06 bpw Präzision. Ungeeignet, sobald zwei Threads oder Nebenanfragen parallel laufen.',
    },
    command: `# Build glimmer_worker.cu natively (sm_120a) and serve strictly C=1:\npython3 server.py --model Ember-Glimmer-1.5-30B-4.06bpw --draft DFlash-2 --max-context 262144`,
    commandNotes: {
      en: 'Only use with pure C=1 vanilla Pi (no /advisor, no subagents, no background title calls). Switch to NInfer or Basalt for C>=2.',
      de: 'Nur mit reinem C=1 (z. B. Vanilla Pi ohne /advisor, Subagents oder Titel-Calls) nutzen. Ab C>=2 auf NInfer oder Basalt wechseln.',
    },
    harnessPairing: {
      en: 'Strict C=1 vanilla Pi or solo chat UI only.',
      de: 'Ausschließlich reines C=1 in Vanilla Pi oder Solo-Chat.',
    },
  };
}

function optMistral16GB(ramGb: number, arch: string, multi: boolean): StackOption {
  const has64 = ramGb >= 64;
  if (has64 && multi) {
    return {
      id: 'mistral-16gb-64ram-multi',
      roleLabel: { en: '#1 16 GB + 64 GB RAM Long-Context Multi-Agent', de: '#1 16 GB + 64 GB RAM Langkontext-Multi-Agent' },
      modelName: 'Mistral 5 Nano (95B-A7B)',
      modelLicense: 'Mistral 5 Open-Weight',
      quantPack: 'OrbitQuant STQ-2.5bit (35.6 GB, FP8 KV)',
      engine: ENGINES.ninfer,
      evidence: 'measured',
      evidenceNote: {
        en: 'Measured on 16 GB RTX 5080 + 64 GB RAM (0.0 MB/s disk spill)',
        de: 'Gemessen auf 16-GB-RTX-5080 + 64 GB RAM (0,0 MB/s Disk-Spill)',
      },
      decodeSpeed: { en: '230.5 tok/s agg (C=4) · 164.1 agg (C=2)', de: '230,5 tok/s gesamt (C=4) · 164,1 gesamt (C=2)' },
      perStreamSpeed: { en: '58.7 tok/s/stream (C=4) · 83.0/s (C=2)', de: '58,7 tok/s pro Stream (C=4) · 83,0/s (C=2)' },
      prefillOrTtft: { en: '0.81s (C=2) / 1.57s (C=4) warm TTFT', de: '0,81 s (C=2) / 1,57 s (C=4) warme TTFT' },
      contextCeiling: { en: '4x128K or 2x256K (524K agg, 12/12 needles)', de: '4x128K oder 2x256K (524K gesamt, 12/12 Fakten)' },
      memoryBehavior: { en: '0.0 MB/s NVMe spill · 100% RAM + VRAM resident', de: '0,0 MB/s NVMe-Spill · 100 % in RAM + VRAM' },
      qualityAnchor: { en: 'KL 0.018 code · 12/12 needles @ 415K live', de: 'KL 0,018 Code · 12/12 Fakten @ 415K live' },
      verdict: {
        en: '64 GB RAM turns a 16 GB GPU into a monster multi-agent host for Mistral 5 Nano: 59 tok/s per stream across 4 simultaneous 128K sessions with 1.57s warm TTFT.',
        de: '64 GB RAM machen aus einer 16-GB-GPU einen extrem starken Host für Mistral 5 Nano: 59 tok/s pro Stream bei 4 parallelen 128K-Sessions und 1,57 s warmer TTFT.',
      },
      command: `ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 131072 --max-concurrency 4 --kv-dtype fp8 \\\n  --expert-residency host --expert-host-mib 40960 --expert-locked-mib 0 --host-cache-mib 2048`,
      commandNotes: {
        en: 'Want 100% bit-exact lossless MXFP4 instead? NInfer MXFP4 holds 113.4 tok/s agg (28.6/s) at 4x128K with 0 MB/s disk spill.',
        de: 'Lieber 100 % verlustfreies MXFP4? NInfer MXFP4 schafft 113,4 tok/s gesamt (28,6/s) bei 4x128K ohne Disk-Spill.',
      },
      harnessPairing: {
        en: 'Hermes Agent, OpenClaw in NemoClaw/OpenShell, or Paperclip multi-agent org.',
        de: 'Hermes Agent, OpenClaw in NemoClaw/OpenShell oder Paperclip.',
      },
    };
  }
  if (arch === 'blackwell' && multi) {
    return {
      id: 'mistral-16gb-basalt-mxfp4-32ram',
      roleLabel: { en: '100% Lossless MXFP4 Multi-Stream on 16 GB + 32 GB RAM', de: '100 % verlustfreies MXFP4 im Multi-Stream (16 GB + 32 GB RAM)' },
      modelName: 'Mistral 5 Nano (95B-A7B)',
      modelLicense: 'Mistral 5 Open-Weight',
      quantPack: 'Native MXFP4 (lossless, --resident-budget-gib 22)',
      engine: ENGINES.basalt,
      evidence: 'measured',
      evidenceNote: {
        en: 'Measured on physical 16 GB RTX 5080 with --resident-budget-gib 22 + Gen4/5 NVMe (12/12 needles)',
        de: 'Gemessen auf echter 16-GB-RTX-5080 mit --resident-budget-gib 22 + Gen4/5 NVMe (12/12 Fakten)',
      },
      decodeSpeed: { en: '100.2 tok/s agg (C=4) · 86.3 agg (C=2)', de: '100,2 tok/s gesamt (C=4) · 86,3 gesamt (C=2)' },
      perStreamSpeed: { en: '32.1 tok/s/stream (C=4) · 47.4/s (C=2)', de: '32,1 tok/s pro Stream (C=4) · 47,4/s (C=2)' },
      prefillOrTtft: { en: '1.32s (C=2) / 2.97s (C=4) warm TTFT', de: '1,32 s (C=2) / 2,97 s (C=4) warme TTFT' },
      contextCeiling: { en: '4x128K or 2x256K (524K agg, 12/12 needles)', de: '4x128K oder 2x256K (524K gesamt, 12/12 Fakten)' },
      memoryBehavior: { en: '22 GiB host RAM + ~1.3 GB/s Gen4/5 NVMe', de: '22 GiB System-RAM + ~1,3 GB/s Gen4/5 NVMe' },
      qualityAnchor: { en: 'KL 0.0000 (lossless) · 97.6% HE · 97.8% AIME', de: 'KL 0,0000 (verlustfrei) · 97,6 % HE · 97,8 % AIME' },
      verdict: {
        en: 'On Blackwell 16 GB paired with a fast Gen4/5 NVMe, Basalt runs 100% lossless MXFP4 across 4 concurrent 128K threads at 32 tok/s per stream while staying inside 32 GB System RAM.',
        de: 'Auf Blackwell 16 GB mit schneller Gen4/5-NVMe schafft Basalt 100 % verlustfreies MXFP4 über 4 parallele 128K-Threads mit 32 tok/s pro Stream innerhalb von 32 GB System-RAM.',
      },
      command: `basalt serve ~/models/Mistral-5-Nano-Preview-MXFP4.basalt \\\n  --host 127.0.0.1 --port 8080 --max-context 131072 --max-running 4 \\\n  --kv fp8 --resident-budget-gib 22`,
      commandNotes: {
        en: 'If your NVMe is slower (<2 GB/s), prefer NInfer STQ-2.5bit to reduce disk traffic.',
        de: 'Bei langsamerer SSD (<2 GB/s) weiche lieber auf NInfer STQ-2.5bit aus, um den Disk-Traffic zu senken.',
      },
      harnessPairing: {
        en: 'Hermes Agent or OpenClaw in NemoClaw / OpenShell.',
        de: 'Hermes Agent oder OpenClaw in NemoClaw / OpenShell.',
      },
    };
  }
  return {
    id: `mistral-16gb-${multi ? 'multi' : 'single'}`,
    roleLabel: multi
      ? { en: '524K Multi-Stream Mistral 5 Nano on 16 GB', de: '524K Multi-Stream Mistral 5 Nano auf 16 GB' }
      : { en: '1M-Context Mistral 5 Nano on 16 GB VRAM', de: '1M-Kontext Mistral 5 Nano auf 16 GB VRAM' },
    modelName: 'Mistral 5 Nano (95B-A7B)',
    modelLicense: 'Mistral 5 Open-Weight',
    quantPack: multi ? 'OrbitQuant STQ-2.5bit (35.6 GB, FP8 KV)' : 'NInfer-all MXFP4 (lossless 1M) · or Strata IQ3_S (198 tok/s)',
    engine: ENGINES.ninfer,
    evidence: 'measured',
    evidenceNote: {
      en: multi
        ? 'Measured on physical 16 GB RTX 5080 (STQ-3bit 70.5 tok/s @ 32 GB RAM; STQ-2.5bit 230.5 tok/s @ 64 GB RAM)'
        : 'Measured on physical 16 GB RTX 5080 (104.4 -> 69.0 tok/s lossless 1M, 4/4 @ 965K · Strata IQ3_S 197.5 tok/s)',
      de: multi
        ? 'Gemessen auf 16-GB-RTX-5080 (STQ-3bit 70,5 tok/s @ 32 GB RAM; STQ-2.5bit 230,5 tok/s @ 64 GB RAM)'
        : 'Gemessen auf 16-GB-RTX-5080 (104,4 -> 69,0 tok/s verlustfreies 1M, 4/4 @ 965K · Strata IQ3_S 197,5 tok/s)',
    },
    decodeSpeed: multi
      ? { en: '70.5 to 140 tok/s agg (C=4, 32 GB RAM)', de: '70,5 bis 140 tok/s gesamt (C=4, 32 GB RAM)' }
      : { en: '104.4 -> 69.0 tok/s lossless 1M · 197.5 (Strata IQ3_S)', de: '104,4 -> 69,0 tok/s verlustfrei 1M · 197,5 (Strata IQ3_S)' },
    perStreamSpeed: multi
      ? { en: '26 to 35 tok/s per stream @ C=4', de: '26 bis 35 tok/s pro Stream @ C=4' }
      : undefined,
    prefillOrTtft: {
      en: '5,144 tok/s @ 131K · 4,129 @ 960K (cold NVMe: 6,197 @ 32K!)',
      de: '5.144 tok/s @ 131K · 4.129 @ 960K (kalte NVMe: 6.197 @ 32K!)',
    },
    contextCeiling: multi
      ? { en: '4x128K or 2x256K (524K agg)', de: '4x128K oder 2x256K (524K gesamt)' }
      : { en: '1M context verified (4/4 needle PASS @ 965K at 68.9 tok/s!)', de: '1M Kontext verifiziert (4/4 Fakten @ 965K bei 68,9 tok/s!)' },
    memoryBehavior: { en: '16 GiB VRAM caches extra hot experts (+35 to 50% vs 12 GB)', de: '16 GiB VRAM cachen mehr heiße Experten (+35 bis 50 % vs. 12 GB)' },
    qualityAnchor: { en: '97.6% HumanEval · 97.8% AIME · 100% 965K needle', de: '97,6 % HumanEval · 97,8 % AIME · 100 % 965K Fakten' },
    verdict: {
      en: 'Measured on a physical 16 GB RTX 5080: NInfer runs 100% lossless MXFP4 up to 1M tokens at 104 to 69 tok/s (4/4 PASS @ 965K), and still hits 53.9 tok/s code straight off cold NVMe. For pure C=1 speed under 512K, Strata IQ3_S hit 197.5 tok/s prose / 173.2 code.',
      de: 'Gemessen auf einer 16-GB-RTX-5080: NInfer fährt 100 % verlustfreies MXFP4 bis 1M Tokens mit 104 bis 69 tok/s (4/4 @ 965K) und schafft selbst von kalter NVMe noch 53,9 tok/s Code. Für maximales C=1-Tempo bis 512K erreichte Strata IQ3_S 197,5 tok/s Prosa / 173,2 Code.',
    },
    command: multi
      ? `ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 131072 --max-concurrency 4 --kv-dtype fp8 \\\n  --expert-residency host --expert-host-mib 20480 --expert-locked-mib 0 --host-cache-mib 2048`
      : `ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-Preview-MXFP4-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 1048576 --max-concurrency 1 --kv-dtype fp8`,
    commandNotes: {
      en: 'Want fastest solo C=1 speed? Strata 0.2.44 IQ3_S hit 197.5 tok/s prose / 173.2 code (256K, 4/4 @ 241K), and Strata Compact hit 180.6 tok/s (512K, 5,619 pp @ 32K, 77x cache). Cap --max-context 262144 for daily work to free VRAM for hot experts.',
      de: 'Für maximales C=1-Tempo schafft Strata 0.2.44 IQ3_S 197,5 tok/s Prosa / 173,2 Code (256K, 4/4 @ 241K) und Strata Compact 180,6 tok/s (512K, 5.619 pp @ 32K, 77x Cache). Im Alltag unter 256K --max-context 262144 setzen für mehr Experten-VRAM.',
    },
    harnessPairing: {
      en: 'Hermes Agent or OpenClaw (NInfer for multi-slot; Strata for solo C=1 only).',
      de: 'Hermes Agent oder OpenClaw (NInfer für Multi-Slot, Strata nur für Solo C=1).',
    },
  };
}

function optGlimmer24GB(arch: string, multi: boolean): StackOption {
  if (!multi && arch === 'ampere') {
    return {
      id: 'glimmer-24gb-strata-3090',
      roleLabel: { en: '#1 RTX 3090 24 GB Coding Champion', de: '#1 RTX 3090 24-GB Coding-Sieger' },
      modelName: 'Muse Glimmer 1.5 30B',
      modelLicense: 'Apache 2.0',
      quantPack: 'GSQ-RCO-IQ3_XXS + DFlash-2 (q8_0 KV)',
      engine: ENGINES.strata,
      evidence: 'measured',
      evidenceNote: {
        en: 'Measured on physical 24 GB RTX 3090 (1.8x to 2.6x faster than NInfer)',
        de: 'Gemessen auf echter 24-GB-RTX-3090 (1,8x bis 2,6x schneller als NInfer)',
      },
      decodeSpeed: { en: '278.8 tok/s code · 86.6 @ 131K · 77.6 @ 483K', de: '278,8 tok/s Code · 86,6 @ 131K · 77,6 @ 483K' },
      prefillOrTtft: { en: '1,429 tok/s prefill · 0.46s warm TTFT (107x)', de: '1.429 tok/s Einlesen · 0,46 s warme TTFT (107x)' },
      contextCeiling: { en: '512K context (4/4 needle PASS @ 483K)', de: '512K Kontext (4/4 Fakten bestanden @ 483K)' },
      memoryBehavior: { en: '22.78 GiB VRAM · 0 MB/s disk · 16 GB RAM enough', de: '22,78 GiB VRAM · 0 MB/s Disk · 16 GB RAM reichen' },
      qualityAnchor: { en: '98.2% HumanEval · 93.3% AIME · 99.7% BF16 recovery', de: '98,2 % HumanEval · 93,3 % AIME · 99,7 % BF16-Erhalt' },
      verdict: {
        en: 'On an RTX 3090, Strata crushes NInfer across every single context depth from 2K to 483K (+33% code, 2.3x faster at 131K, 2.6x at 262K). Only switch to NInfer on 24 GB if you need 1M context or C=4 multi-slot.',
        de: 'Auf einer RTX 3090 schlägt Strata NInfer über jede Kontexttiefe von 2K bis 483K deutlich (+33 % Code, 2,3x schneller bei 131K, 2,6x bei 262K). Zu NInfer wechselst du auf 24 GB erst für 1M Kontext oder C=4 Multi-Slot.',
      },
      command: `strata launch --family glimmer --model GSQ-RCO-IQ3_XXS --context 512k --kv q8_0 --draft on --vision off`,
      commandNotes: {
        en: 'Need Vision ON for browser/GUI agents? Change --vision on and drop --context to 256k.',
        de: 'Für Vision / Browser-Agenten einfach --vision on setzen und --context auf 256k begrenzen.',
      },
      harnessPairing: {
        en: 'Vanilla Pi or Oh My Pi (Hashline) inside Gondolin micro-VM.',
        de: 'Vanilla Pi oder Oh My Pi (Hashline) in der Gondolin-Micro-VM.',
      },
    };
  }
  return {
    id: `glimmer-24gb-ninfer-${multi ? 'multi' : 'single'}`,
    roleLabel: multi
      ? { en: '#1 24 GB Multi-Agent Coding & Vision Stack', de: '#1 24-GB Multi-Agent Coding- & Vision-Stack' }
      : { en: '24 GB Coding + 1M Context & Vision Stack', de: '24-GB Coding- + 1M-Kontext- & Vision-Stack' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'GSQ-RCO-IQ3_XXS (int8 / sk4v4 KV)',
    engine: ENGINES.ninfer,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on physical RTX 3090 (1M fit) + verified NInfer 4090 (257 tok/s code)',
      de: 'Gemessen auf echter RTX 3090 (1M Fit) + NInfer-4090-Referenz (257 tok/s Code)',
    },
    decodeSpeed: multi
      ? { en: '200 to 320+ tok/s agg (C=4)', de: '200 bis 320+ tok/s gesamt (C=4)' }
      : { en: '209 to 257 tok/s code (DFlash-2)', de: '209 bis 257 tok/s Code (DFlash-2)' },
    perStreamSpeed: multi ? { en: '55 to 85 tok/s per stream @ C=4', de: '55 bis 85 tok/s pro Stream @ C=4' } : undefined,
    prefillOrTtft: { en: '1,430 to 3,380 tok/s prefill · <0.30s warm TTFT', de: '1.430 bis 3.380 tok/s Einlesen · <0,30 s warme TTFT' },
    contextCeiling: multi
      ? { en: '4x128K (512K agg) or 4x256K (sk4v4)', de: '4x128K (512K gesamt) oder 4x256K (sk4v4)' }
      : { en: 'Up to 1M context in 24 GB VRAM', de: 'Bis zu 1M Kontext in 24 GB VRAM' },
    memoryBehavior: { en: '22 GiB VRAM · 0 MB/s disk · clean Vision headroom', de: '22 GiB VRAM · 0 MB/s Disk · reichlich Vision-Headroom' },
    qualityAnchor: { en: '98.2% HumanEval · 93.3% AIME · 1.3% injection', de: '98,2 % HumanEval · 93,3 % AIME · 1,3 % Injection-Risiko' },
    verdict: {
      en: '24 GB VRAM holds dense Muse Glimmer 1.5 IQ3_XXS plus 512K+ multi-slot KV cache and Vision with zero disk spill. Use sk4v4 KV if running DFlash-2 past 128K.',
      de: '24 GB VRAM nehmen Muse Glimmer 1.5 IQ3_XXS samt 512K+ Multi-Slot-KV-Cache und Vision ohne Disk-Spill auf. Wenn du DFlash-2 über 128K nutzt, bleib bei sk4v4-KV.',
    },
    command: multi
      ? `ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 131072 --max-concurrency 4 --kv-dtype sk4v4 \\\n  --embedding-residency host --spec dflash2`
      : `ninfer-serve ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 524288 --max-concurrency 1 --kv-dtype sk4v4 \\\n  --embedding-residency host --spec dflash2`,
    commandNotes: {
      en: 'Using --kv-dtype int8 instead of sk4v4? Pass --spec none past 128K to avoid the NInfer DFlash-2 reversal.',
      de: 'Wenn du --kv-dtype int8 statt sk4v4 nutzt, setze ab 128K --spec none gegen den NInfer-DFlash-2-Einbruch.',
    },
    harnessPairing: {
      en: 'Oh My Pi (worktrees + /advisor), OpenCode, or Open Instinct + local browser-use.',
      de: 'Oh My Pi (Worktrees + /advisor), OpenCode oder Open Instinct + lokales browser-use.',
    },
  };
}

function optMistral24GB(arch: string, ramGb: number, multi: boolean): StackOption {
  const has64 = ramGb >= 64;
  const isAda = arch === 'ada' || arch === 'blackwell';
  if (isAda && has64) {
    return {
      id: `mistral-24gb-basalt40-${multi ? 'multi' : 'single'}`,
      roleLabel: { en: '#1 24 GB Lossless MXFP4 + 1M Context', de: '#1 24-GB Verlustfreies MXFP4 + 1M Kontext' },
      modelName: 'Mistral 5 Nano (95B-A7B)',
      modelLicense: 'Mistral 5 Open-Weight',
      quantPack: 'Native MXFP4 (lossless 55.2 GiB, FP8 KV, spec=8)',
      engine: ENGINES.basalt40,
      evidence: 'measured',
      evidenceNote: {
        en: 'Measured on physical 24 GB RTX 4090 (PCIe 4 x16, 1M ctx)',
        de: 'Gemessen auf echter 24-GB-RTX-4090 (PCIe 4 x16, 1M Kontext)',
      },
      decodeSpeed: multi
        ? { en: '180 to 250+ tok/s agg (C=4)', de: '180 bis 250+ tok/s gesamt (C=4)' }
        : { en: '220.5 tok/s prose · 168.4 code · 103.3 @ 965K!', de: '220,5 tok/s Prosa · 168,4 Code · 103,3 @ 965K!' },
      perStreamSpeed: multi ? { en: '45 to 65 tok/s per stream @ C=4', de: '45 bis 65 tok/s pro Stream @ C=4' } : undefined,
      prefillOrTtft: { en: '3,586 tok/s prefill (NInfer: 7,597 @ 131K / 5,920 @ 960K!)', de: '3.586 tok/s Einlesen (NInfer: 7.597 @ 131K / 5.920 @ 960K!)' },
      contextCeiling: { en: '1M context (4/4 needle verified @ 965K)', de: '1M Kontext (4/4 Fakten verifiziert @ 965K)' },
      memoryBehavior: { en: '0 MB/s disk spill in 64 GB+ RAM', de: '0 MB/s Disk-Spill ab 64 GB RAM' },
      qualityAnchor: { en: 'KL 0.0000 (lossless) · 97.6% HE · 97.8% AIME', de: 'KL 0,0000 (verlustfrei) · 97,6 % HE · 97,8 % AIME' },
      verdict: {
        en: 'Bit-exact lossless Mistral 5 Nano at over 100 tok/s even at 965K tokens on a single RTX 4090. If your main job is ingesting massive 500K to 1M codebases/PDFs cold, NInfer-all prefilled 2.1x faster (5,920 tok/s at 960K, 163s total!).',
        de: 'Bitgenau verlustfreies Mistral 5 Nano mit über 100 tok/s selbst bei 965K Tokens auf einer RTX 4090. Wenn du oft 500K bis 1M Dokumente kalt einliest, war NInfer-all beim Prefill 2,1x schneller (5.920 tok/s bei 960K, 163 s gesamt).',
      },
      command: `basalt serve ~/models/Mistral-5-Nano-Preview-MXFP4.basalt \\\n  --host 127.0.0.1 --port 8080 --kv fp8 --spec 8 \\\n  --max-context ${multi ? '262144 --max-running 4' : '1048576'}`,
      commandNotes: {
        en: 'Prefer 7.6K tok/s cold prefill for giant PDF/repo ingestion? Use NInfer-all MXFP4 instead.',
        de: 'Für 7,6K tok/s kaltes Einlesen riesiger PDFs oder Repos nutze NInfer-all MXFP4.',
      },
      harnessPairing: {
        en: 'Hermes Agent, OpenClaw in NemoClaw/OpenShell, or multi-agent Paperclip.',
        de: 'Hermes Agent, OpenClaw in NemoClaw/OpenShell oder Paperclip.',
      },
    };
  }
  return {
    id: `mistral-24gb-${has64 ? '64' : '32'}-${multi ? 'multi' : 'single'}`,
    roleLabel: { en: '24 GB Long-Context Mistral 5 Nano (Up to 1M)', de: '24-GB Langkontext Mistral 5 Nano (bis 1M)' },
    modelName: 'Mistral 5 Nano (95B-A7B)',
    modelLicense: 'Mistral 5 Open-Weight',
    quantPack: multi
      ? 'OrbitQuant STQ-2.5bit (NInfer, 35.6 GB, FP8 KV)'
      : has64
        ? 'Strata Ultra (47.2 GiB, DMTP5)'
        : 'Strata Compact (35.5 GiB, DMTP5)',
    engine: multi ? ENGINES.ninfer : ENGINES.strata,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on physical 24 GB RTX 4090 (Strata Compact 232 tok/s · NInfer 7.6K prefill)',
      de: 'Gemessen auf echter 24-GB-RTX-4090 (Strata Compact 232 tok/s · NInfer 7,6K Prefill)',
    },
    decodeSpeed: has64
      ? { en: multi ? '130 to 210 tok/s agg (C=4)' : '120 to 232 tok/s (Strata) · 98 tok/s lossless (NInfer)', de: multi ? '130 bis 210 tok/s gesamt (C=4)' : '120 bis 232 tok/s (Strata) · 98 tok/s verlustfrei (NInfer)' }
      : { en: multi ? '120 to 165 tok/s agg (C=4)' : '118.7 tok/s (Strata Ultra 16G+NVMe) · 65 tok/s lossless NVMe', de: multi ? '120 bis 165 tok/s gesamt (C=4)' : '118,7 tok/s (Strata Ultra 16G+NVMe) · 65 tok/s verlustfrei NVMe' },
    prefillOrTtft: { en: '4,180 to 7,662 tok/s prefill (NInfer: 5,920 @ 960K)', de: '4.180 bis 7.662 tok/s Einlesen (NInfer: 5.920 @ 960K)' },
    contextCeiling: { en: '4x128K to 1M context (4/4 needle @ 965K)', de: '4x128K bis 1M Kontext (4/4 Fakten @ 965K)' },
    memoryBehavior: has64
      ? { en: '0 MB/s disk spill in 64 GB RAM', de: '0 MB/s Disk-Spill in 64 GB RAM' }
      : { en: '24 GB VRAM caches ~40% of weights; minimal RAM/NVMe spill', de: '24 GB VRAM cachen ~40 % der Gewichte; kaum Disk-Spill' },
    qualityAnchor: { en: '97.0 to 98.2% HumanEval · 97.8 to 98.9% AIME 2024', de: '97,0 bis 98,2 % HumanEval · 97,8 bis 98,9 % AIME 2024' },
    verdict: {
      en: '24 GB VRAM makes Mistral 5 Nano effortless even on 16 to 32 GB System RAM (Strata Ultra hit 118.7 tok/s on 16 GB RAM + NVMe). For multi-agent C=4, run NInfer-all so prefix caches stay intact.',
      de: 'Mit 24 GB VRAM läuft Mistral 5 Nano selbst bei 16 bis 32 GB System-RAM flüssig (Strata Ultra schaffte 118,7 tok/s bei 16 GB RAM + NVMe). Für C=4 Multi-Agenten nimm NInfer-all, damit alle Prefix-Caches erhalten bleiben.',
    },
    command: multi
      ? `ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --no-webui \\\n  --max-context 131072 --max-concurrency 4 --kv-dtype fp8`
      : `strata launch --family nemochonk --model ${has64 ? 'Ultra' : 'Compact'} --context 256k --mtp on`,
    commandNotes: {
      en: 'Switch to NInfer-all MXFP4 if you need 7.6K tok/s cold prefill or multi-slot concurrency.',
      de: 'Für 7,6K tok/s kaltes Einlesen oder Multi-Slot-Parallelität zu NInfer-all MXFP4 wechseln.',
    },
    harnessPairing: {
      en: 'Hermes Agent or OpenClaw (NInfer for multi-agent; Strata for solo C=1).',
      de: 'Hermes Agent oder OpenClaw (NInfer für Multi-Agent, Strata für Solo C=1).',
    },
  };
}

function optGlimmer32GB(multi: boolean): StackOption {
  return {
    id: `glimmer-32gb-basalt-${multi ? 'multi' : 'single'}`,
    roleLabel: { en: '#1 32 GB Blackwell Coding, Vision & 1M King', de: '#1 32-GB-Blackwell Coding-, Vision- & 1M-Sieger' },
    modelName: 'Muse Glimmer 1.5 30B',
    modelLicense: 'Apache 2.0',
    quantPack: 'Basalt STQ 3.00bpw-Attn3.50 (int8 KV, spec=16)',
    engine: ENGINES.basalt,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on physical 32 GB RTX PRO 4500 Blackwell (4/4 PASS @ 965K)',
      de: 'Gemessen auf echter 32-GB-RTX-PRO-4500 Blackwell (4/4 bestanden @ 965K)',
    },
    decodeSpeed: multi
      ? { en: '260 to 380+ tok/s agg (C=4)', de: '260 bis 380+ tok/s gesamt (C=4)' }
      : { en: '347.2 tok/s code · 152.9 @ 65K · 112.4 @ 965K!', de: '347,2 tok/s Code · 152,9 @ 65K · 112,4 @ 965K!' },
    perStreamSpeed: multi ? { en: '70 to 100 tok/s per stream @ C=4', de: '70 bis 100 tok/s pro Stream @ C=4' } : undefined,
    prefillOrTtft: { en: '3,586 tok/s prefill (Strata: 5,632) · 0.25s warm TTFT', de: '3.586 tok/s Einlesen (Strata: 5.632) · 0,25 s warme TTFT' },
    contextCeiling: multi
      ? { en: '4x256K (1M agg int8 KV in VRAM!)', de: '4x256K (1M gesamt int8-KV im VRAM!)' }
      : { en: '1M context (20.5 GiB peak VRAM, 4/4 @ 965K)', de: '1M Kontext (20,5 GiB Peak-VRAM, 4/4 @ 965K)' },
    memoryBehavior: { en: '20.5 GiB VRAM · 11+ GiB free for Vision + multi-slot', de: '20,5 GiB VRAM · 11+ GiB frei für Vision & Multi-Slot' },
    qualityAnchor: { en: '99.4% HumanEval · 93.3% AIME · 5.71x DFlash gain', de: '99,4 % HumanEval · 93,3 % AIME · 5,71x DFlash-Schub' },
    verdict: {
      en: 'Zero compromises: 99.4% HumanEval, full 1M int8 KV cache 100% inside VRAM, DFlash-2 stays +57% to +471% faster all the way to 960K (5.8x faster than NInfer at 965K), plus full headroom for Vision.',
      de: 'Null Kompromisse: 99,4 % HumanEval, voller 1M int8-KV-Cache komplett im VRAM, DFlash-2 bleibt bis 960K durchgehend +57 % bis +471 % schneller (5,8x vor NInfer bei 965K) und reichlich Platz für Vision.',
    },
    command: `basalt serve ~/models/Muse-Glimmer-1.5-30B-STQ-3.00bpw-Attn3.50.basalt \\\n  --host 127.0.0.1 --port 8080 --kv int8 --spec 16 \\\n  --max-context ${multi ? '262144 --max-running 4' : '1048576'}`,
    commandNotes: {
      en: 'Want 5,632 tok/s prefill on C=1? Strata IQ3_XXS won prefill (1.57x vs Basalt), while Basalt wins decode at every depth.',
      de: 'Brauchst du 5.632 tok/s Prefill bei C=1? Dort lag Strata IQ3_XXS vorn (1,57x), beim Schreiben gewinnt Basalt in jeder Tiefe.',
    },
    harnessPairing: {
      en: 'Oh My Pi (worktrees + /advisor), OpenCode, or Open Instinct + local browser-use.',
      de: 'Oh My Pi (Worktrees + /advisor), OpenCode oder Open Instinct + lokales browser-use.',
    },
  };
}

function optMistral32GB(ramGb: number, multi: boolean): StackOption {
  const lowRam = ramGb <= 32;
  return {
    id: `mistral-32gb-basalt-${lowRam ? 'lowram' : '64ram'}-${multi ? 'multi' : 'single'}`,
    roleLabel: { en: '#1 32 GB Blackwell Lossless 95B + 1M Context', de: '#1 32-GB-Blackwell Verlustfreies 95B + 1M Kontext' },
    modelName: 'Mistral 5 Nano (95B-A7B)',
    modelLicense: 'Mistral 5 Open-Weight',
    quantPack: lowRam ? 'Native MXFP4 (--resident-budget-gib 12 + NVMe)' : 'Native MXFP4 (lossless 55.2 GiB, spec=8, FP8 KV)',
    engine: ENGINES.basalt,
    evidence: 'measured',
    evidenceNote: {
      en: lowRam
        ? 'Measured on physical 32 GB RTX 5090 with --resident-budget-gib 12 + cold NVMe'
        : 'Measured on physical 32 GB RTX 5090 (5-engine shootout winner)',
      de: lowRam
        ? 'Gemessen auf echter 32-GB-RTX-5090 mit --resident-budget-gib 12 + kalter NVMe'
        : 'Gemessen auf echter 32-GB-RTX-5090 (Sieger im 5-Engine-Vergleich)',
    },
    decodeSpeed: lowRam
      ? { en: '155.1 tok/s lossless (12G RAM + NVMe!)', de: '155,1 tok/s verlustfrei (12G RAM + NVMe!)' }
      : { en: '495.2 tok/s prose · 383.5 code · 207.9 @ 524K!', de: '495,2 tok/s Prosa · 383,5 Code · 207,9 @ 524K!' },
    perStreamSpeed: multi
      ? { en: lowRam ? '40 to 65 tok/s/stream @ C=4' : '90 to 140 tok/s/stream @ C=4', de: lowRam ? '40 bis 65 tok/s pro Stream @ C=4' : '90 bis 140 tok/s pro Stream @ C=4' }
      : undefined,
    prefillOrTtft: { en: '17,240 tok/s prefill @ 131K · 15,286 @ 524K!', de: '17.240 tok/s Einlesen @ 131K · 15.286 @ 524K!' },
    contextCeiling: { en: multi ? '4x256K (1M agg)' : '1M context (4/4 needle PASS)', de: multi ? '4x256K (1M gesamt)' : '1M Kontext (4/4 Fakten bestanden)' },
    memoryBehavior: lowRam
      ? { en: '32 GB VRAM + 12 to 22 GiB RAM + Gen4/5 NVMe', de: '32 GB VRAM + 12 bis 22 GiB RAM + Gen4/5 NVMe' }
      : { en: '0 MB/s disk spill in 64 GB RAM (10.5x faster than llama.cpp!)', de: '0 MB/s Disk-Spill in 64 GB RAM (10,5x schneller als llama.cpp!)' },
    qualityAnchor: { en: 'KL 0.0000 (lossless) · 97.6% HE · 97.8% AIME', de: 'KL 0,0000 (verlustfrei) · 97,6 % HE · 97,8 % AIME' },
    verdict: {
      en: 'Engine beats quant: lossless MXFP4 in Basalt beat 100%-VRAM 2.25 bpw Strata on decode AND crushed it 4x on prefill (17.2K vs 4.2K tok/s) and 45x on prefill vs llama.cpp.',
      de: 'Engine schlägt Quant: Verlustfreies MXFP4 in Basalt schlug selbst 2,25-bpw-Strata im Schreiben und überrollte es beim Einlesen um das 4-Fache (17,2K vs. 4,2K tok/s) sowie llama.cpp um das 45-Fache.',
    },
    command: `basalt serve ~/models/Mistral-5-Nano-Preview-MXFP4.basalt \\\n  --host 127.0.0.1 --port 8080 --kv fp8 --spec 8 \\\n  --max-context ${multi ? '262144 --max-running 4' : '1048576'}${lowRam ? ' --resident-budget-gib 12' : ''}`,
    commandNotes: {
      en: 'Keep --spec 8 enabled on Blackwell 32 GB for peak throughput.',
      de: 'Lass --spec 8 auf 32 GB Blackwell immer an für maximales Tempo.',
    },
    harnessPairing: {
      en: 'Hermes Agent, Paperclip multi-agent fleet, or OpenClaw inside OpenShell.',
      de: 'Hermes Agent, Paperclip-Flotte oder OpenClaw in OpenShell.',
    },
  };
}

function optWorkstation96GB(goal: string, multi: boolean): StackOption {
  const isGlimmer = goal === 'coding' || goal === 'vision_gui';
  const isQwen = goal === 'fast_subagents';
  return {
    id: `workstation-96gb-${goal}-${multi ? 'multi' : 'single'}`,
    roleLabel: { en: 'All-VRAM Workstation / Production Team Node', de: 'All-VRAM Workstation / Produktiver Team-Node' },
    modelName: isQwen ? 'Qwen 4 35B A3B' : isGlimmer ? 'Muse Glimmer 1.5 30B (+ Mistral 5 Nano)' : 'Mistral 5 Nano (95B-A7B)',
    modelLicense: isQwen || isGlimmer ? 'Apache 2.0' : 'Mistral 5 Open-Weight',
    quantPack: isQwen
      ? 'NVFP4 / UD-Q4_K_M (all-VRAM, 34 GiB)'
      : isGlimmer
        ? 'MXFP8 (30 GiB) or STQ 3.00 + Mistral 5 Nano MXFP4 co-resident!'
        : 'Native MXFP4 / NVFP4 (59 GiB, 100% VRAM!)',
    engine: multi ? ENGINES.vllm : ENGINES.basalt,
    evidence: 'measured',
    evidenceNote: {
      en: 'Measured on RTX PRO 6000 Blackwell 96 GB (Qwen 4 333 tok/s, 13.5K prefill) + Basalt/vLLM refs',
      de: 'Gemessen auf RTX PRO 6000 Blackwell 96 GB (Qwen 4 333 tok/s, 13,5K Prefill) + Basalt/vLLM-Ref',
    },
    decodeSpeed: isQwen
      ? { en: '333 tok/s (llama.cpp) · 458 to 1,242 tok/s (Basalt ref)', de: '333 tok/s (llama.cpp) · 458 bis 1.242 tok/s (Basalt Ref)' }
      : { en: '350 to 500+ tok/s solo · 8 to 64+ concurrent streams (vLLM)', de: '350 bis 500+ tok/s solo · 8 bis 64+ parallele Streams (vLLM)' },
    prefillOrTtft: { en: '13,555 to 22,900 tok/s prefill · sub-0.2s TTFT', de: '13.555 bis 22.900 tok/s Einlesen · <0,2 s TTFT' },
    contextCeiling: { en: '1M context (or multi-model simultaneous serving)', de: '1M Kontext (oder mehrere Modelle gleichzeitig im VRAM)' },
    memoryBehavior: { en: '100% VRAM-resident · zero host offload · BF16 still not worth it vs 4-bit/FP8', de: '100 % im VRAM · null Offload · BF16 lohnt sich weiter nicht gegenüber 4-Bit/FP8' },
    qualityAnchor: { en: '99.4% HE (Glimmer) · 97.8% AIME (Mistral 5) · 95.1% HE (Qwen 4 Q4)', de: '99,4 % HE (Glimmer) · 97,8 % AIME (Mistral 5) · 95,1 % HE (Qwen 4 Q4)' },
    verdict: {
      en: 'At 48 to 96 GB VRAM you can hold full-precision 4-bit/FP8 models 100% on GPU, serve 8 to 64+ concurrent agents with vLLM/SGLang, or run Muse Glimmer 1.5 + Mistral 5 Nano side by side for role-based routing. Skip BF16: 4-bit/MXFP4 matches quality at 1.7x to 4x the speed.',
      de: 'Mit 48 bis 96 GB VRAM liegen alle Gewichte komplett auf der GPU. Du kannst über vLLM/SGLang 8 bis 64+ parallele Agenten bedienen oder Muse Glimmer 1.5 und Mistral 5 Nano parallel im VRAM halten. Spar dir BF16: 4-Bit/MXFP4 hält die Qualität bei 1,7x bis 4x höherem Tempo.',
    },
    command: multi
      ? `# Production multi-agent serving (100% VRAM on 96 GB):\nvllm serve ${isQwen ? 'Qwen/Qwen4-35B-A3B' : isGlimmer ? 'meta-models/Muse-Glimmer-1.5-30B' : 'mistralai/NemoChonk-Nano-95B-A7B-Preview'} \\\n  --max-model-len 262144 --enable-prefix-caching --kv-cache-dtype fp8 --port 8000`
      : isQwen
        ? `basalt serve ~/models/Qwen4-35B-A3B-STQ-4.000bpw-24GB.basalt \\\n  --host 127.0.0.1 --port 8080 --kv nvfp4 --max-context 262144`
        : isGlimmer
          ? `basalt serve ~/models/Muse-Glimmer-1.5-30B-STQ-3.00bpw-Attn3.50.basalt \\\n  --host 127.0.0.1 --port 8080 --kv int8 --spec 16 --max-context 1048576`
          : `basalt serve ~/models/Mistral-5-Nano-Preview-MXFP4.basalt \\\n  --host 127.0.0.1 --port 8080 --kv fp8 --spec 8 --max-context 1048576`,
    commandNotes: {
      en: 'On a 96 GB card you can also host Muse Glimmer 1.5 MXFP8 (~30 GiB) + Mistral 5 Nano MXFP4 (~59 GiB) simultaneously on separate ports for Hermes/Paperclip routing.',
      de: 'Auf einer 96-GB-Karte passen Muse Glimmer 1.5 MXFP8 (~30 GiB) und Mistral 5 Nano MXFP4 (~59 GiB) sogar gleichzeitig auf zwei Ports für Hermes-/Paperclip-Routing.',
    },
    harnessPairing: {
      en: 'Multi-model routing: Glimmer 1.5 for coding/GUI, Mistral 5 Nano for 1M research, Qwen 4 for instant cron/triage via Paperclip or Hermes inside OpenShell.',
      de: 'Multi-Modell-Routing: Glimmer 1.5 fürs Coden/GUI, Mistral 5 Nano für 1M-Analyse, Qwen 4 für Heartbeats via Paperclip oder Hermes in OpenShell.',
    },
  };
}

// ---------- Apple Silicon Recipes ----------

function resolveApple(q: HardwareQuery): RecommendationResult {
  const multi = q.concurrency === 'multi_agent';
  const profileSummary = {
    en: `Apple Silicon Mac · ${q.appleRamGb} GB Unified Memory · ${
      q.concurrency === 'single' ? 'Single Thread (C=1)' : q.concurrency === 'single_agent' ? 'Single Agent (C=1 to 2)' : 'Parallel Agents (C=2 to 4)'
    }`,
    de: `Apple Silicon Mac · ${q.appleRamGb} GB Unified Memory · ${
      q.concurrency === 'single' ? 'Single Thread (C=1)' : q.concurrency === 'single_agent' ? 'Einzelner Agent (C=1 bis 2)' : 'Parallele Agenten (C=2 bis 4)'
    }`,
  };

  let primary: StackOption;
  const alternatives: StackOption[] = [];

  if (q.appleRamGb === 32) {
    primary = {
      id: 'mac-32gb-glimmer',
      roleLabel: { en: '#1 32 GB Mac Zero-Swap Daily Driver', de: '#1 32-GB-Mac Allrounder ohne Swap' },
      modelName: 'Muse Glimmer 1.5 30B',
      modelLicense: 'Apache 2.0',
      quantPack: multi ? 'GSQ-RCO-IQ3_XXS (~12 GB, q8_0 KV)' : '4-bit MLX / UD-IQ4_XS (~15 to 16 GB)',
      engine: multi ? ENGINES.llamacpp : ENGINES.mlx,
      evidence: 'verified_ref',
      evidenceNote: {
        en: 'Verified memory fit & community Metal benchmarks (~22 to 24 GB macOS wired budget)',
        de: 'Verifiziertes Speicherbudget (~22 bis 24 GB macOS Wired Limit) + Metal-Referenzwerte',
      },
      decodeSpeed: multi
        ? { en: '~30 to 55 tok/s agg (C=2, M-Pro/Max)', de: '~30 bis 55 tok/s gesamt (C=2, M-Pro/Max)' }
        : { en: '~25 to 45 tok/s (M-Pro/Max bandwidth dependent)', de: '~25 bis 45 tok/s (abhängig von M-Pro/Max-Bandbreite)' },
      perStreamSpeed: multi ? { en: '~16 to 28 tok/s/stream @ C=2', de: '~16 bis 28 tok/s pro Stream @ C=2' } : undefined,
      prefillOrTtft: { en: '~400 to 900 tok/s Metal prefill · <0.5s warm switch', de: '~400 bis 900 tok/s Metal-Prefill · <0,5 s warmer Wechsel' },
      contextCeiling: multi ? { en: '2x32K to 2x64K (0 GB swap)', de: '2x32K bis 2x64K (0 GB Swap)' } : { en: '64K to 128K (0 GB swap)', de: '64K bis 128K (0 GB Swap)' },
      memoryBehavior: { en: '12 to 18 GB total · stays safely under macOS 24 GB ceiling', de: '12 bis 18 GB gesamt · sicher unter dem 24-GB-macOS-Limit' },
      qualityAnchor: { en: '98.2% HumanEval · 74.1% DeepSWE ref · native Vision', de: '98,2 % HumanEval · 74,1 % DeepSWE Ref · natives Vision' },
      verdict: {
        en: '32 GB Unified Memory leaves ~22 to 24 GB for models without swapping. Dense Muse Glimmer 1.5 fits completely in memory, writes 68% fewer tokens per task than Qwen 4, and supports vision for browser/GUI work.',
        de: 'Auf einem 32-GB-Mac stehen ~22 bis 24 GB ohne Swap frei. Das 30B-Dense-Modell Muse Glimmer 1.5 passt komplett hinein, braucht 68 % weniger Output-Tokens pro Aufgabe als Qwen 4 und bringt natives Vision mit.',
      },
      command: multi
        ? `llama-server -m ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS.gguf \\\n  -ngl 99 -fa on -ctk q8_0 -ctv q8_0 --ctx-size 65536 --parallel 2 \\\n  --cache-ram 4096 --host 127.0.0.1 --port 8080`
        : `mlx_lm.server --model mlx-community/Muse-Glimmer-1.5-30B-4bit --host 127.0.0.1 --port 8080`,
      commandNotes: {
        en: 'Use --parallel 2 in llama.cpp on 32 GB Macs (4 parallel long threads risk swap). Prefer GGUF? Swap to llama-server -m ~/models/Muse-Glimmer-1.5-30B-UD-IQ4_XS.gguf with -fa on and --cache-ram 4096.',
        de: 'Bleib bei llama.cpp auf 32-GB-Macs bei --parallel 2 (4 lange parallele Threads drücken sonst in den Swap). Lieber GGUF? Dann llama-server mit Muse-Glimmer-1.5-30B-UD-IQ4_XS.gguf, -fa on und --cache-ram 4096.',
      },
      harnessPairing: {
        en: 'Vanilla Pi or Oh My Pi (lean <1.5K prompt preserves your 32 GB memory ceiling).',
        de: 'Vanilla Pi oder Oh My Pi (der schlanke <1,5K-Prompt schont dein 32-GB-Speicherbudget).',
      },
    };

    alternatives.push({
      id: 'mac-32gb-qwen38-27b',
      roleLabel: { en: 'Proven Classic Coding Alternative (32 GB Mac)', de: 'Bewährte Coding-Alternative (32-GB-Mac)' },
      modelName: 'Qwen 3.8 27B (Dense)',
      modelLicense: 'Apache 2.0',
      quantPack: 'Q4_K_M / MLX 4-bit (~18 GB)',
      engine: ENGINES.llamacpp,
      evidence: 'verified_ref',
      evidenceNote: { en: 'Community Apple Silicon 32 GB standard reference', de: 'Community-Standard für 32-GB-Macs' },
      decodeSpeed: { en: '~18 to 35 tok/s (M-Pro/Max)', de: '~18 bis 35 tok/s (M-Pro/Max)' },
      prefillOrTtft: { en: '~300 to 700 tok/s Metal prefill', de: '~300 bis 700 tok/s Metal-Prefill' },
      contextCeiling: { en: '32K to 64K context (0 swap)', de: '32K bis 64K Kontext (0 Swap)' },
      memoryBehavior: { en: '~18 to 20 GB resident', de: '~18 bis 20 GB im Speicher' },
      qualityAnchor: { en: 'Strong multilingual & German code/prose', de: 'Starkes Deutsch & solides Coding' },
      verdict: {
        en: 'Clean zero-swap fallback if you prefer standard Q4_K_M GGUF/MLX weights with wide IDE/Ollama compatibility.',
        de: 'Saubere Zero-Swap-Alternative mit maximaler Kompatibilität für GGUF/MLX und lokale IDE-Tools.',
      },
      command: `llama-server -m ~/models/Qwen3.8-27B-Q4_K_M.gguf \\\n  -ngl 99 -fa on -ctk q8_0 -ctv q8_0 --ctx-size 32768 --cache-ram 4096 --port 8080`,
      commandNotes: { en: 'Keep context at 32K to 64K so macOS does not page to SSD.', de: 'Kontext bei 32K bis 64K halten, damit macOS nicht auslagert.' },
      harnessPairing: { en: 'Pi, OpenCode, or local chat UI.', de: 'Pi, OpenCode oder lokales Chat-UI.' },
    });
  } else if (q.appleRamGb === 48) {
    const qwenMac: StackOption = {
      id: 'mac-48gb-qwen4-measured',
      roleLabel: { en: '#1 Measured 48 GB Mac Stack (0.00 GB Swap · 250K Ctx)', de: '#1 Gemessener 48-GB-Mac-Stack (0,00 GB Swap · 250K)' },
      modelName: 'Qwen 4 35B A3B',
      modelLicense: 'Apache 2.0',
      quantPack: 'Unsloth UD-Q4_K_M (35.2 GB disk · lazy CPU PLE)',
      engine: ENGINES.llamacpp,
      evidence: 'measured',
      evidenceNote: {
        en: 'Directly measured by Nando (2h 06m run on Mac mini M4 Pro 48 GB, 0.00 GB swap)',
        de: 'Direkt gemessen von Nando (2 h 06 min Lauf auf Mac mini M4 Pro 48 GB, 0,00 GB Swap)',
      },
      decodeSpeed: { en: '66.6 tok/s code (MTP 3) · 42.7 tok/s prose (MTP off)', de: '66,6 tok/s Code (MTP 3) · 42,7 tok/s Prosa (MTP aus)' },
      perStreamSpeed: multi ? { en: '~25 to 35 tok/s/stream (C=2, --parallel 2)', de: '~25 bis 35 tok/s pro Stream (C=2, --parallel 2)' } : undefined,
      prefillOrTtft: { en: '549 -> 399 tok/s prefill · 0.53s 100K chat switch (414x!)', de: '549 -> 399 tok/s Einlesen · 0,53 s 100K-Wechsel (414x!)' },
      contextCeiling: { en: '131K daily · 256K verified (3/3 needle @ 250K, 49.7 tok/s q8_0)', de: '131K Alltag · 256K geprüft (3/3 Fakten @ 250K, 49,7 tok/s q8_0)' },
      memoryBehavior: { en: '23 to 37.5 GiB RSS · 0.00 GB swap · ~40 to 65 W wall!', de: '23 bis 37,5 GiB RSS · 0,00 GB Swap · nur ~40 bis 65 W!' },
      qualityAnchor: { en: '95.1% HumanEval · 93.8% AIME 2024 · 6/6 128K Multi-Hop', de: '95,1 % HumanEval · 93,8 % AIME 2024 · 6/6 128K Multi-Hop' },
      verdict: {
        en: 'Our 2-hour Mac mini M4 Pro benchmark proved Qwen 4 35B runs completely swap-free at 40 to 65 W wall power thanks to lazy PLE loading (-ot per_layer_token_embd=CPU). MTP 3 jumps coding by +58% (turn MTP off for prose, where it drops -15%).',
        de: 'Unser 2-Stunden-Test auf dem Mac mini M4 Pro zeigte: Qwen 4 35B läuft dank Lazy-PLE-Flag (-ot per_layer_token_embd=CPU) komplett ohne Swap bei 40 bis 65 W Stromverbrauch. MTP 3 beschleunigt Code um +58 % (bei reiner Prosa ausschalten, da sonst -15 %).',
      },
      command: `llama-server -m ~/models/Qwen4-35B-A3B-UD-Q4_K_M-00001-of-00002.gguf \\\n  --load-mode mmap --lazy-mode on -ot per_layer_token_embd=CPU -ngl 99 \\\n  -ub 1024 --ctx-size ${multi ? '131072 --parallel 2' : '131072 --parallel 1'} --cache-ram 4096 \\\n  --spec-type draft-mtp --spec-draft-n-max 3 \\\n  --host 127.0.0.1 --port 8080`,
      commandNotes: {
        en: 'For 250K deep documents, set --ctx-size 262144 -ctk q8_0 -ctv q8_0 (measured 49.7 tok/s write at 250K!). Remove --spec-type flags for pure prose writing.',
        de: 'Für 250K-Dokumente nutze --ctx-size 262144 -ctk q8_0 -ctv q8_0 (49,7 tok/s Schreiben bei 250K!). Für reines Texten die --spec-type-Flags weglassen.',
      },
      harnessPairing: {
        en: 'Pi, Oh My Pi, or OpenCode; keep reasoning/history intact so your 0.53s prefix cache stays warm.',
        de: 'Pi, Oh My Pi oder OpenCode; lass den Verlauf unverändert, damit der 0,53-s-Prefix-Cache warm bleibt.',
      },
    };

    const glimmer48: StackOption = {
      id: 'mac-48gb-glimmer',
      roleLabel: { en: 'Higher Coding SWE + Vision & Low Injection (48 GB Mac)', de: 'Stärkeres SWE-Coding, Vision & wenig Injection (48-GB-Mac)' },
      modelName: 'Muse Glimmer 1.5 30B',
      modelLicense: 'Apache 2.0',
      quantPack: 'MLX 4-bit / UD-IQ4_XS (15 GB, tons of KV headroom)',
      engine: multi ? ENGINES.llamacpp : ENGINES.mlx,
      evidence: 'verified_ref',
      evidenceNote: { en: 'Verified 48 GB Apple Silicon footprint + MLX/oMLX ref (~45 to 65 tok/s)', de: 'Verifizierter 48-GB-Footprint + MLX/oMLX-Referenz (~45 bis 65 tok/s)' },
      decodeSpeed: { en: '~45 to 65 tok/s (M-Pro/Max)', de: '~45 bis 65 tok/s (M-Pro/Max)' },
      prefillOrTtft: { en: '~1,000 to 1,500+ tok/s Metal prefill', de: '~1.000 bis 1.500+ tok/s Metal-Prefill' },
      contextCeiling: { en: '256K+ context (or 2x128K multi-slot)', de: '256K+ Kontext (oder 2x128K Multi-Slot)' },
      memoryBehavior: { en: '~16 to 24 GB used · huge headroom for IDE + Docker + Vision', de: '~16 bis 24 GB belegt · viel Reserve für IDE, Docker & Vision' },
      qualityAnchor: { en: '74.1% DeepSWE ref · 32.1% OSWorld · 1.3% injection', de: '74,1 % DeepSWE Ref · 32,1 % OSWorld · 1,3 % Injection-Risiko' },
      verdict: {
        en: 'Uses half the RAM of Qwen 4 while scoring +11 pts higher on DeepSWE and emitting 3.1x fewer output tokens. Best choice on 48 GB Macs for GUI/Vision agents or parallel IDE work.',
        de: 'Belegt nur halb so viel RAM wie Qwen 4, liegt bei DeepSWE aber +11 Punkte vorn und braucht 3,1x weniger Output-Tokens. Beste Wahl auf 48-GB-Macs für Vision/GUI oder schwere IDE-Sessions.',
      },
      command: multi
        ? `llama-server -m ~/models/Muse-Glimmer-1.5-30B-UD-IQ4_XS.gguf \\\n  -ngl 99 -fa on -ctk q8_0 -ctv q8_0 --ctx-size 131072 --parallel 2 \\\n  --cache-ram 4096 --host 127.0.0.1 --port 8080`
        : `mlx_lm.server --model mlx-community/Muse-Glimmer-1.5-30B-4bit --host 127.0.0.1 --port 8080`,
      commandNotes: {
        en: 'Prefer GGUF with prefix caching? Run llama-server -m ~/models/Muse-Glimmer-1.5-30B-UD-IQ4_XS.gguf -ngl 99 -fa on --cache-ram 4096.',
        de: 'Lieber GGUF mit Prefix-Cache? Dann llama-server -m ~/models/Muse-Glimmer-1.5-30B-UD-IQ4_XS.gguf -ngl 99 -fa on --cache-ram 4096.',
      },
      harnessPairing: { en: 'Oh My Pi (Hashline) or Open Instinct + local browser-use.', de: 'Oh My Pi (Hashline) oder Open Instinct + lokales browser-use.' },
    };

    const mistral48: StackOption = {
      id: 'mac-48gb-mistral',
      roleLabel: { en: '95B Long-Context Reasoning Option (48 GB Mac)', de: '95B Langkontext-Option (48-GB-Mac)' },
      modelName: 'Mistral 5 Nano (95B-A7B)',
      modelLicense: 'Mistral 5 Open-Weight',
      quantPack: 'GSQ-RCO-IQ3_S (37.2 GiB) or IQ2_S (31.7 GiB)',
      engine: ENGINES.strata,
      evidence: 'verified_ref',
      evidenceNote: { en: 'Cross-vendor Strata / Metal reference (tight on 48 GB, leaves ~10 GB for macOS)', de: 'Strata-/Metal-Referenz (eng auf 48 GB, ~10 GB für macOS lassen)' },
      decodeSpeed: { en: '~30 to 65 tok/s (chip bandwidth dependent)', de: '~30 bis 65 tok/s (abhängig von Chip-Bandbreite)' },
      prefillOrTtft: { en: '~500 to 1,200 tok/s prefill', de: '~500 bis 1.200 tok/s Einlesen' },
      contextCeiling: { en: '128K to 256K (tiny 5.0 KiB/tok FP8 KV)', de: '128K bis 256K (winziger 5,0 KiB/Tok FP8-KV)' },
      memoryBehavior: { en: '32 to 38 GiB resident (close heavy browser tabs)', de: '32 bis 38 GiB belegt (schwere Browser-Tabs schließen)' },
      qualityAnchor: { en: '96.3 to 98.2% HE · 98.9% AIME 2024', de: '96,3 bis 98,2 % HE · 98,9 % AIME 2024' },
      verdict: {
        en: 'Fits inside 48 GB using IQ2_S (31.7 GiB) with huge context headroom thanks to Mistral 5 Nano hybrid recurrent layers.',
        de: 'Passt als IQ2_S (31,7 GiB) in 48 GB und bietet dank hybrider Recurrent-Layer viel Kontext-Spielraum.',
      },
      command: `strata launch --family nemochonk --model GSQ-RCO-IQ2_S --context 128k --mtp on`,
      commandNotes: { en: 'If macOS starts swapping, keep context at 64K to 128K.', de: 'Falls macOS swapt, Kontext bei 64K bis 128K halten.' },
      harnessPairing: { en: 'Solo C=1 personal agent or document analysis.', de: 'Solo C=1 Personal-Agent oder Dokumentenanalyse.' },
    };

    if (q.goal === 'vision_gui') {
      primary = glimmer48;
      alternatives.push(qwenMac, mistral48);
    } else if (q.goal === 'personal_long_ctx' && !multi) {
      primary = mistral48;
      alternatives.push(qwenMac, glimmer48);
    } else {
      primary = qwenMac;
      alternatives.push(glimmer48, mistral48);
    }
  } else if (q.appleRamGb === 64) {
    primary = {
      id: 'mac-64gb-primary',
      roleLabel: { en: '#1 64 GB Mac Sweet Spot (Zero-Swap Full-Power)', de: '#1 64-GB-Mac Sweet Spot (ohne Swap)' },
      modelName: q.goal === 'personal_long_ctx' ? 'Mistral 5 Nano (95B-A7B)' : 'Muse Glimmer 1.5 30B',
      modelLicense: q.goal === 'personal_long_ctx' ? 'Mistral 5 Open-Weight' : 'Apache 2.0',
      quantPack:
        q.goal === 'personal_long_ctx'
          ? 'GSQ-RCO-IQ3_S (37.2 GiB) or Strata Ultra (47.2 GiB)'
          : 'UD-Q5_K_M / MLX 4-bit (18 to 20 GB, near-BF16)',
      engine: multi ? ENGINES.llamacpp : q.goal === 'personal_long_ctx' ? ENGINES.strata : ENGINES.mlx,
      evidence: 'verified_ref',
      evidenceNote: {
        en: 'Verified 64 GB Unified Memory fit + Apple Silicon Metal refs',
        de: 'Verifizierter 64-GB-Unified-Memory-Fit + Apple-Silicon-Referenzen',
      },
      decodeSpeed:
        q.goal === 'personal_long_ctx'
          ? { en: '~45 to 85 tok/s (M-Pro/Max)', de: '~45 bis 85 tok/s (M-Pro/Max)' }
          : { en: '~45 to 75 tok/s (M-Max) · ~35 to 55 (M-Pro)', de: '~45 bis 75 tok/s (M-Max) · ~35 bis 55 (M-Pro)' },
      perStreamSpeed: multi ? { en: '~20 to 40 tok/s/stream (C=2 to 4)', de: '~20 bis 40 tok/s pro Stream (C=2 bis 4)' } : undefined,
      prefillOrTtft: { en: '~800 to 1,800 tok/s Metal prefill', de: '~800 bis 1.800 tok/s Metal-Prefill' },
      contextCeiling: { en: multi ? '4x64K or 2x256K' : '256K to 512K (0 swap)', de: multi ? '4x64K oder 2x256K' : '256K bis 512K (0 Swap)' },
      memoryBehavior: { en: 'Zero swap with comfortable macOS + IDE headroom', de: 'Kein Swap, reichlich Luft für macOS und IDE' },
      qualityAnchor: {
        en: q.goal === 'personal_long_ctx' ? '98.2% HE · 98.9% AIME 2024' : '97.0% Top-1 vs BF16 · 74.1% DeepSWE ref',
        de: q.goal === 'personal_long_ctx' ? '98,2 % HE · 98,9 % AIME 2024' : '97,0 % Top-1 vs. BF16 · 74,1 % DeepSWE Ref',
      },
      verdict: {
        en: '64 GB Unified Memory is the comfortable Apple Silicon tier where 30B dense runs near-BF16 (Q5/Q6) and 95B Mistral 5 Nano fits fully in memory without swap.',
        de: '64 GB Unified Memory sind die entspannte Apple-Silicon-Klasse: 30B Dense läuft fast auf BF16-Niveau (Q5/Q6), und Mistral 5 Nano (95B) passt komplett ohne Swap in den Speicher.',
      },
      command:
        q.goal === 'personal_long_ctx' && !multi
          ? `strata launch --family nemochonk --model GSQ-RCO-IQ3_S --context 256k --mtp on`
          : multi
            ? `llama-server -m ~/models/Muse-Glimmer-1.5-30B-UD-Q5_K_M.gguf \\\n  -ngl 99 -fa on -ctk q8_0 -ctv q8_0 --ctx-size 131072 --parallel 4 \\\n  --cache-ram 8192 --host 127.0.0.1 --port 8080`
            : `mlx_lm.server --model mlx-community/Muse-Glimmer-1.5-30B-4bit --host 127.0.0.1 --port 8080`,
      commandNotes: {
        en: 'Add Qwen 4 35B UD-Q4_K_M as a fast alternate for 67+ tok/s coding bursts (64 GB leaves ~28 GB free!).',
        de: 'Qwen 4 35B UD-Q4_K_M läuft auf 64 GB genauso entspannt (~28 GB frei) für 67+ tok/s beim Coden.',
      },
      harnessPairing: {
        en: 'Oh My Pi, Hermes Agent, or OpenCode with --cache-ram 8192.',
        de: 'Oh My Pi, Hermes Agent oder OpenCode mit --cache-ram 8192.',
      },
    };
    alternatives.push({
      id: 'mac-64gb-qwen4',
      roleLabel: { en: 'Fastest Low-Active MoE on 64 GB Mac', de: 'Schnellstes 3B-Active-MoE auf 64-GB-Mac' },
      modelName: 'Qwen 4 35B A3B',
      modelLicense: 'Apache 2.0',
      quantPack: 'UD-Q4_K_M (35.2 GB, 0 swap)',
      engine: ENGINES.llamacpp,
      evidence: 'measured',
      evidenceNote: { en: 'Measured on 48 GB M4 Pro (66.6 tok/s code); 64 GB adds 16 GB cache headroom', de: 'Gemessen auf 48 GB M4 Pro (66,6 tok/s Code); 64 GB bieten 16 GB mehr Cache-Reserve' },
      decodeSpeed: { en: '67 to 90+ tok/s code (M4/M5 Pro & Max)', de: '67 bis 90+ tok/s Code (M4/M5 Pro & Max)' },
      prefillOrTtft: { en: '550 to 1,200+ tok/s prefill · 0.42s warm switch', de: '550 bis 1.200+ tok/s Einlesen · 0,42 s warmer Wechsel' },
      contextCeiling: { en: '256K verified (or 4x64K parallel)', de: '256K verifiziert (oder 4x64K parallel)' },
      memoryBehavior: { en: '0.00 GB swap · ~28 GB free for apps & KV cache', de: '0,00 GB Swap · ~28 GB frei für Apps & KV-Cache' },
      qualityAnchor: { en: '95.1% HumanEval · 93.8% AIME 2024', de: '95,1 % HumanEval · 93,8 % AIME 2024' },
      verdict: {
        en: 'Because Qwen 4 only activates ~3B parameters per token, it flies on Apple Silicon memory bandwidth and handles 256K effortlessly.',
        de: 'Weil Qwen 4 pro Token nur ~3B Parameter aktiviert, fliegt es auf Apple-Silicon-Speicherbandbreite und meistert 256K mühelos.',
      },
      command: `llama-server -m ~/models/Qwen4-35B-A3B-UD-Q4_K_M-00001-of-00002.gguf \\\n  --load-mode mmap --lazy-mode on -ot per_layer_token_embd=CPU -ngl 99 \\\n  -ub 1024 --ctx-size 262144 --parallel ${multi ? '4' : '1'} --cache-ram 8192 \\\n  --spec-type draft-mtp --spec-draft-n-max 3 --port 8080`,
      commandNotes: { en: 'Omit --spec-type flags if mostly writing long prose.', de: 'Für reine Textarbeit die --spec-type-Flags weglassen.' },
      harnessPairing: { en: 'Paperclip subagents, Pi, or OpenCode.', de: 'Paperclip-Subagents, Pi oder OpenCode.' },
    });
  } else {
    // 128 GB or 256 GB Mac Studio / Max / Ultra
    const is256 = q.appleRamGb >= 256;
    primary = {
      id: `mac-${q.appleRamGb}gb-ds4`,
      roleLabel: is256
        ? { en: '#1 256 GB+ Mac Studio: Frontier 284B to 552B MoEs', de: '#1 256-GB+ Mac Studio: Frontier-MoEs (284B bis 552B)' }
        : { en: '#1 128 GB M-Max Unlock: DeepSeek V4 Flash (284B)', de: '#1 128-GB-M-Max-Unlock: DeepSeek V4 Flash (284B)' },
      modelName: is256 ? 'DeepSeek V4.1 / GLM 5.3 Flash (321B to 552B)' : 'DeepSeek V4 Flash (284B MoE)',
      modelLicense: 'Open-Weight (MIT / Apache 2.0)',
      quantPack: is256 ? '4-bit / Q4 MLX or DwarfStar (ds4) Metal' : 'DwarfStar (ds4) Q2-imatrix (~83 to 105 GB)',
      engine: ENGINES.ds4,
      evidence: 'verified_ref',
      evidenceNote: {
        en: 'Verified DwarfStar (antirez/ds4) Metal benchmarks on 128 GB M-Max (26 to 40 tok/s)',
        de: 'Verifizierte DwarfStar-(antirez/ds4)-Metal-Benchmarks auf 128 GB M-Max (26 bis 40 tok/s)',
      },
      decodeSpeed: is256
        ? { en: '30 to 60+ tok/s (M-Ultra 800 to 1,200 GB/s)', de: '30 bis 60+ tok/s (M-Ultra 800 bis 1.200 GB/s)' }
        : { en: '26 to 40 tok/s decode (M3/M5 Max 128 GB)', de: '26 bis 40 tok/s Schreiben (M3/M5 Max 128 GB)' },
      prefillOrTtft: { en: '377 to 448+ tok/s Metal prefill (~8s model load)', de: '377 bis 448+ tok/s Metal-Prefill (~8 s Ladezeit)' },
      contextCeiling: { en: '128K to 256K+ context (0 swap)', de: '128K bis 256K+ Kontext (0 Swap)' },
      memoryBehavior: { en: 'Zero-copy Unified Memory · 100% resident · silent & low-watt', de: 'Zero-Copy Unified Memory · 100 % im RAM · leise & sparsam' },
      qualityAnchor: { en: '~76% mini-swe-agent SWE-Bench ref on DeepSeek V4 Flash', de: '~76 % SWE-Bench-Referenz (mini-swe-agent) auf DeepSeek V4 Flash' },
      verdict: {
        en: is256
          ? 'At 256 GB+ M-Ultra you cross into true datacenter-class open MoEs (321B to 552B) or can keep Muse Glimmer 1.5 Q8_0 + lossless Mistral 5 Nano MXFP4 + Qwen 4 all loaded at the same time for multi-model agent routing.'
          : '128 GB M-Max unlocks 284B frontier sparse MoEs at 26 to 40 tok/s in a silent desktop machine, OR lets you run 100% lossless Mistral 5 Nano MXFP4 (59 GiB) + Muse Glimmer 1.5 Q8_0 (28 GiB) simultaneously.',
        de: is256
          ? 'Ab 256 GB M-Ultra laufen echte 321B- bis 552B-MoEs leise auf dem Schreibtisch. Oder du lädst Muse Glimmer 1.5 Q8_0, verlustfreies Mistral 5 Nano MXFP4 und Qwen 4 gleichzeitig für Multi-Modell-Routing.'
          : '128 GB M-Max schalten 284B-Frontier-MoEs mit 26 bis 40 tok/s im leisen Desktop frei, oder du betreibst verlustfreies Mistral 5 Nano MXFP4 (59 GiB) und Muse Glimmer 1.5 Q8_0 (28 GiB) parallel im Speicher.',
      },
      command: `# DwarfStar (ds4) native Metal server for DeepSeek V4 Flash:\nds4-server --model ~/models/DeepSeek-V4-Flash-Q2-imatrix --port 8080\n\n# Or dual-model routing on 128 GB+: run Mistral 5 Nano MXFP4 + Muse Glimmer 1.5 Q8_0 via mlx_lm / llama-server`,
      commandNotes: {
        en: 'For giant 744B+ SSD-streamed archival models (GLM-5.2/5.3), pair with Colibrì (JustVugg/colibri) on Metal zero-copy.',
        de: 'Für riesige 744B+-Modelle von SSD (GLM-5.2/5.3) nutze Colibrì (JustVugg/colibri) mit Metal Zero-Copy.',
      },
      harnessPairing: {
        en: 'Hermes Agent or Paperclip with per-subagent model routing across co-resident models.',
        de: 'Hermes Agent oder Paperclip mit rollenbasiertem Routing zwischen parallelen Modellen.',
      },
    };

    alternatives.push({
      id: `mac-${q.appleRamGb}gb-dual-local`,
      roleLabel: { en: 'Dual-Model Multi-Agent Stack (Zero Wait)', de: 'Dual-Modell Multi-Agent-Stack (sofortiges Tempo)' },
      modelName: 'Mistral 5 Nano MXFP4 + Muse Glimmer 1.5 Q8_0',
      modelLicense: 'Open-Weight + Apache 2.0',
      quantPack: '59 GiB + 28 GiB = 87 GiB total (both 100% resident!)',
      engine: ENGINES.mlx,
      evidence: 'verified_ref',
      evidenceNote: { en: 'M5 Max 128 GB ref: Muse Glimmer 46 to 56 tok/s @ 128K', de: 'M5 Max 128 GB Ref: Muse Glimmer 46 bis 56 tok/s @ 128K' },
      decodeSpeed: { en: '45 to 90+ tok/s (both models hot simultaneously)', de: '45 bis 90+ tok/s (beide Modelle gleichzeitig im RAM)' },
      prefillOrTtft: { en: 'Zero model-swap delay between coding and 1M research', de: 'Null Ladezeit beim Wechsel zwischen Coding und 1M-Analyse' },
      contextCeiling: { en: '256K to 1M context', de: '256K bis 1M Kontext' },
      memoryBehavior: { en: '~87 GiB combined · zero disk spill', de: '~87 GiB zusammen · null Disk-Spill' },
      qualityAnchor: { en: 'Near-BF16 Glimmer (98.6% Top-1) + Bit-Exact Mistral 5 Nano', de: 'Nahe BF16 Glimmer (98,6 % Top-1) + bitgenaues Mistral 5 Nano' },
      verdict: {
        en: 'Instead of swapping models, keep Glimmer 1.5 Q8_0 on port 8080 (coding/vision) and lossless Mistral 5 Nano on port 8081 (long-context memory) simultaneously.',
        de: 'Statt ständig Modelle zu entladen, halte Glimmer 1.5 Q8_0 auf Port 8080 (Coding/Vision) und verlustfreies Mistral 5 Nano auf Port 8081 (Langkontext) gleichzeitig bereit.',
      },
      command: `mlx_lm.server --model mlx-community/Muse-Glimmer-1.5-30B-8bit --port 8080 &\nllama-server -m ~/models/Mistral-5-Nano-MXFP4.gguf -ngl 99 -fa on --ctx-size 262144 --port 8081`,
      commandNotes: { en: 'Bind both ports inside Hermes Agent or Oh My Pi (--model / --plan / /advisor).', de: 'Beide Ports direkt in Hermes Agent oder Oh My Pi (--model / /advisor) eintragen.' },
      harnessPairing: { en: 'Hermes Agent per-subagent routing or Oh My Pi /advisor.', de: 'Hermes Agent Subagent-Routing oder Oh My Pi /advisor.' },
    });
  }

  return {
    profileSummary,
    primary,
    cliGuide: buildCliGuide(primary, q),
    alternatives,
    traps: buildTraps(q, primary),
    upgradeRoi: buildUpgradeRoi(q),
    agentStackTip: makeHarnessTip(q),
  };
}

// ---------- AMD / Intel / Unified APU Recipes ----------

function resolveAmdIntel(q: HardwareQuery): RecommendationResult {
  const multi = q.concurrency === 'multi_agent';
  const tierLabels = {
    discrete_12_16: { en: '12 to 16 GB AMD Radeon / Intel Arc', de: '12 bis 16 GB AMD Radeon / Intel Arc' },
    workstation_32: { en: '32 GB AMD R9700 / Intel Arc Pro B70', de: '32 GB AMD R9700 / Intel Arc Pro B70' },
    unified_128: { en: '128 to 192 GB Unified (Strix Halo / DGX Spark)', de: '128 bis 192 GB Unified (Strix Halo / DGX Spark)' },
  };
  const profileSummary = {
    en: `${tierLabels[q.amdIntelTier].en} · ${multi ? 'Parallel Agents (C=2 to 4)' : 'Single Thread / Agent'}`,
    de: `${tierLabels[q.amdIntelTier].de} · ${multi ? 'Parallele Agenten (C=2 bis 4)' : 'Single Thread / Agent'}`,
  };

  let primary: StackOption;
  const alternatives: StackOption[] = [];

  if (q.amdIntelTier === 'discrete_12_16') {
    primary = {
      id: 'amd-intel-12-16',
      roleLabel: { en: '#1 Cross-Vendor 12 to 16 GB Stack', de: '#1 Cross-Vendor 12- bis 16-GB-Stack' },
      modelName: q.goal === 'personal_long_ctx' ? 'Mistral 5 Nano (95B-A7B)' : 'Muse Glimmer 1.5 30B',
      modelLicense: q.goal === 'personal_long_ctx' ? 'Mistral 5 Open-Weight' : 'Apache 2.0',
      quantPack: q.goal === 'personal_long_ctx' ? 'GSQ-RCO-IQ2_S / IQ3_S' : 'GSQ-RCO-IQ2_XS (7.72 GiB GPU)',
      engine: multi ? ENGINES.llamacpp : ENGINES.strata,
      evidence: 'verified_ref',
      evidenceNote: {
        en: 'Verified Strata v0.2.38 ref on 12 GB RX 6700 XT (28 tok/s chat, 128K, 0 OOM)',
        de: 'Verifizierte Strata-v0.2.38-Referenz auf 12 GB RX 6700 XT (28 tok/s Chat, 128K, 0 OOM)',
      },
      decodeSpeed: { en: '28 to 65 tok/s (model & card bandwidth dependent)', de: '28 bis 65 tok/s (abhängig von Modell & Karten-Bandbreite)' },
      prefillOrTtft: { en: 'Vulkan 1.2 / ROCm GPU acceleration', de: 'Vulkan 1.2 / ROCm GPU-Beschleunigung' },
      contextCeiling: { en: multi ? '2x64K (llama.cpp --parallel 2)' : '128K context (0 OOM)', de: multi ? '2x64K (llama.cpp --parallel 2)' : '128K Kontext (0 OOM)' },
      memoryBehavior: { en: 'Native Vulkan/ROCm without CUDA lock-in', de: 'Natives Vulkan/ROCm ohne CUDA-Zwang' },
      qualityAnchor: { en: '97.6% HumanEval (Glimmer IQ2_XS) · 98.9% AIME (Mistral IQ2_S)', de: '97,6 % HumanEval (Glimmer IQ2_XS) · 98,9 % AIME (Mistral IQ2_S)' },
      verdict: {
        en: 'CUDA-only engines (Basalt, NInfer) do not run on AMD/Intel, so Strata (C=1) and llama.cpp Vulkan/ROCm (multi-slot C=2 to 4) are your clean cross-vendor paths. Pair with Colibrì (Vulkan 1.2) for giant SSD-streamed MoEs.',
        de: 'Reine CUDA-Engines (Basalt, NInfer) laufen nicht auf AMD/Intel. Für C=1 ist Strata deine stärkste Wahl, für parallele Slots (C=2 bis 4) llama.cpp über Vulkan/ROCm. Für riesige SSD-MoEs ergänzt Colibrì (Vulkan 1.2) das Setup.',
      },
      command: multi
        ? `llama-server -m ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS.gguf \\\n  -ngl 99 -fa on -ctk q8_0 -ctv q8_0 --ctx-size 65536 --parallel 2 --cache-ram 4096 --port 8080`
        : `strata launch --family ${q.goal === 'personal_long_ctx' ? 'nemochonk --model GSQ-RCO-IQ2_S --context 64k' : 'glimmer --model GSQ-RCO-IQ2_XS --context 128k --draft on'}`,
      commandNotes: {
        en: 'Use --parallel 2 in llama.cpp for concurrent agent slots; switch to Colibrì (Vulkan) if streaming 100B+ MoEs from NVMe.',
        de: 'Für parallele Agenten-Slots --parallel 2 in llama.cpp nutzen; für 100B+-MoEs von NVMe auf Colibrì (Vulkan) setzen.',
      },
      harnessPairing: { en: 'Vanilla Pi or Oh My Pi in Docker / OpenShell.', de: 'Vanilla Pi oder Oh My Pi in Docker / OpenShell.' },
    };
  } else if (q.amdIntelTier === 'workstation_32') {
    primary = {
      id: 'amd-intel-32gb',
      roleLabel: { en: '#1 Budget 32 GB Workstation Stack (~€2,000 to €2,300)', de: '#1 Preiswerter 32-GB-Workstation-Stack (~2.000 bis 2.300 €)' },
      modelName: 'Muse Glimmer 1.5 30B',
      modelLicense: 'Apache 2.0',
      quantPack: 'GSQ-RCO-IQ2_XS / IQ3_XXS (Strata) · or Radiance IQR-S-V4 (R9700)',
      engine: multi ? ENGINES.llamacpp : ENGINES.strata,
      evidence: 'verified_ref',
      evidenceNote: {
        en: 'Verified refs: R9700 133 tok/s chat (240 to 512 edits); Arc B70 94 to 102 tok/s; Radiance 2.1M KV!',
        de: 'Verifizierte Referenzen: R9700 133 tok/s Chat (240 bis 512 Edits); Arc B70 94 bis 102 tok/s; Radiance 2,1M KV!',
      },
      decodeSpeed: { en: '94 to 133 tok/s chat · 240 to 512 tok/s code edits (R9700)', de: '94 bis 133 tok/s Chat · 240 bis 512 tok/s Code-Edits (R9700)' },
      prefillOrTtft: { en: 'ROCm / Vulkan / SYCL native kernels', de: 'Native ROCm- / Vulkan- / SYCL-Kernels' },
      contextCeiling: { en: '512K to 2x1M (Radiance on R9700 holds 2.1M i8 KV in 27.4 GiB!)', de: '512K bis 2x1M (Radiance auf R9700 hält 2,1M i8-KV in 27,4 GiB!)' },
      memoryBehavior: { en: '100% VRAM-resident dense 30B + huge KV headroom', de: '100 % VRAM-residentes 30B-Modell + riesiger KV-Cache' },
      qualityAnchor: { en: '98.2% HumanEval · 93.3% AIME · 1.3% injection', de: '98,2 % HumanEval · 93,3 % AIME · 1,3 % Injection-Risiko' },
      verdict: {
        en: 'AMD R9700 (~€2,300) and Intel Arc Pro B70 (~€2,000) undercut NVIDIA 32 GB cards by more than half while still running Muse Glimmer 1.5 at 94 to 133+ tok/s with massive context.',
        de: 'AMD R9700 (~2.300 €) und Intel Arc Pro B70 (~2.000 €) kosten weniger als die Hälfte neuer 32-GB-NVIDIA-Karten und liefern auf Muse Glimmer 1.5 trotzdem 94 bis 133+ tok/s samt riesigem Kontext.',
      },
      command: multi
        ? `llama-server -m ~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS.gguf \\\n  -ngl 99 -fa on -ctk q8_0 -ctv q8_0 --ctx-size 131072 --parallel 4 --cache-ram 8192 --port 8080`
        : `strata launch --family glimmer --model GSQ-RCO-IQ3_XXS --context 512k --kv q8_0 --draft on`,
      commandNotes: {
        en: 'On AMD R9700, also check Radiance 2.12.1 (99 to 104 tok/s with 2x1M int8 KV cache).',
        de: 'Auf einer AMD R9700 lohnt sich zusätzlich Radiance 2.12.1 (99 bis 104 tok/s mit 2x1M int8-KV-Cache).',
      },
      harnessPairing: { en: 'Oh My Pi, OpenCode, or Hermes Agent.', de: 'Oh My Pi, OpenCode oder Hermes Agent.' },
    };
  } else {
    primary = {
      id: 'strix-halo-128gb',
      roleLabel: { en: '#1 128 to 192 GB Unified APU: Sparse MoE Specialist', de: '#1 128- bis 192-GB Unified APU: Sparse-MoE-Spezialist' },
      modelName: 'Mistral 5 Nano (95B-A7B) · or Qwen 3.8 Flash Next (125B)',
      modelLicense: 'Open-Weight / Apache 2.0',
      quantPack: 'Lossless MXFP4 (59 GiB) or Qwen 3.8 Flash Next (80 GB)',
      engine: ENGINES.colibri,
      evidence: 'verified_ref',
      evidenceNote: {
        en: 'Verified Strix Halo (~256 GB/s) & Colibrì O_DIRECT (+65% gain) + DGX Spark refs',
        de: 'Verifizierte Strix-Halo-(~256 GB/s)-, Colibrì-O_DIRECT-(+65 %)- & DGX-Spark-Referenzen',
      },
      decodeSpeed: { en: '35 to 60+ tok/s on 3B to 7B active MoEs', de: '35 bis 60+ tok/s bei MoEs mit 3B bis 7B aktiven Parametern' },
      prefillOrTtft: { en: 'DGX Spark +77% faster prefill vs Strix Halo (similar decode)', de: 'DGX Spark +77 % schnellerer Prefill als Strix Halo (ähnliches Schreiben)' },
      contextCeiling: { en: '256K to 1M context in unified memory', de: '256K bis 1M Kontext im Unified Memory' },
      memoryBehavior: { en: '256 GB/s bandwidth favors sparse MoEs over dense 30B+', de: '256 GB/s Bandbreite bevorteilen schlanke MoEs gegenüber 30B+-Dense-Modellen' },
      qualityAnchor: { en: 'Bit-exact MXFP4 (KL 0.0000) · zero SSD swap', de: 'Bitgenaues MXFP4 (KL 0,0000) · kein SSD-Swap' },
      verdict: {
        en: 'Strix Halo and DGX Spark give you 128 GB+ of memory at ~256 GB/s bandwidth. Physics favors sparse MoE models (3B to 7B active like Qwen 4, Mistral 5 Nano, Qwen 3.8 Flash Next) over dense models here. Enable O_DIRECT in Colibrì (+65% measured on Strix Halo) and COLI_PARK for agent side-calls.',
        de: 'Strix Halo und DGX Spark bieten 128 GB+ Speicher bei ~256 GB/s Bandbreite. Die Physik spricht hier klar für schlanke MoEs (3B bis 7B aktiv wie Qwen 4, Mistral 5 Nano oder Qwen 3.8 Flash Next) statt schwerer Dense-Modelle. In Colibrì unbedingt DIRECT=1 (+65 % auf Strix Halo) und COLI_PARK für Agenten-Nebenanfragen setzen.',
      },
      command: `cd ~/colibri && DIRECT=1 COLI_PARK=1 ./coli serve Mistral-5-Nano-MXFP4 --port 8080`,
      commandNotes: {
        en: 'COLI_PARK cut Hermes Agent Turn-2 latency from 86s down to 4.9s by parking the main KV cache during short title/memory calls.',
        de: 'COLI_PARK drückte die Turn-2-Latenz von Hermes Agent von 86 s auf 4,9 s, weil Nebenanfragen den Haupt-KV-Cache nicht mehr verdrängen.',
      },
      harnessPairing: {
        en: 'Hermes Agent, OpenClaw in OpenShell, or Paperclip multi-agent setups.',
        de: 'Hermes Agent, OpenClaw in OpenShell oder Paperclip.',
      },
    };
  }

  alternatives.push({
    id: 'amd-intel-colibri-alt',
    roleLabel: { en: 'Giant Frontier MoE Option (284B to 744B via NVMe)', de: 'Riesige Frontier-MoEs (284B bis 744B von NVMe)' },
    modelName: 'DeepSeek V4 Flash (284B) / GLM-5.2 (744B)',
    modelLicense: 'Open-Weight',
    quantPack: 'GGUF UD-IQ1_S / Colibrì int4-gs64',
    engine: ENGINES.colibri,
    evidence: 'verified_ref',
    evidenceNote: { en: 'Colibrì verified Vulkan/CUDA/CPU tiered NVMe benchmarks', de: 'Verifizierte Colibrì-Vulkan/CUDA/CPU-NVMe-Benchmarks' },
    decodeSpeed: { en: '1.8 tok/s (744B on Strix Halo) · 9 to 11 tok/s (284B on 24 GB+)', de: '1,8 tok/s (744B auf Strix Halo) · 9 bis 11 tok/s (284B auf 24 GB+)' },
    prefillOrTtft: { en: 'PILOT lookahead + O_DIRECT + multi-NVMe striping', de: 'PILOT-Lookahead + O_DIRECT + Multi-NVMe-Striping' },
    contextCeiling: { en: '64K to 128K (MLA compressed disk KV)', de: '64K bis 128K (komprimierter MLA-Disk-KV)' },
    memoryBehavior: { en: '3-tier VRAM -> RAM -> NVMe streaming', de: '3-Stufen-Streaming: VRAM -> RAM -> NVMe' },
    qualityAnchor: { en: 'Offline overnight analysis & private frontier auditing', de: 'Offline-Batch-Analysen & privates Frontier-Auditing' },
    verdict: {
      en: 'When you care more about raw 284B to 744B intelligence overnight than interactive chat speed, Colibrì streams cold experts straight from NVMe without silent quality cuts.',
      de: 'Wenn dir bei Offline-Analysen über Nacht die volle 284B- bis 744B-Intelligenz wichtiger ist als Chat-Tempo, streamt Colibrì kalte Experten sauber direkt von der NVMe.',
    },
    command: `DIRECT=1 PIPE=1 PILOT=1 ./coli serve DeepSeek-V4-Flash-UD-IQ1_S.gguf --port 8080`,
    commandNotes: { en: 'Run ./coli tune once to auto-calibrate threads and O_DIRECT on your box.', de: 'Einmal ./coli tune laufen lassen, um Threads und O_DIRECT sauber einzumessen.' },
    harnessPairing: { en: 'Overnight batch review, security/legal audits, offline research.', de: 'Nachtläufe, private Vertrags-/Code-Audits, Offline-Analyse.' },
  });

  return {
    profileSummary,
    primary,
    cliGuide: buildCliGuide(primary, q),
    alternatives,
    traps: buildTraps(q, primary),
    upgradeRoi: buildUpgradeRoi(q),
    agentStackTip: makeHarnessTip(q),
  };
}

// ---------- Main Decision Resolver ----------

export function resolveRecommendation(q: HardwareQuery): RecommendationResult {
  if (q.platform === 'apple') {
    return resolveApple(q);
  }
  if (q.platform === 'amd_intel') {
    return resolveAmdIntel(q);
  }

  const multi = q.concurrency === 'multi_agent';
  const singleAgent = q.concurrency === 'single_agent';
  const archLabels = {
    blackwell: 'RTX 50 / PRO Blackwell',
    ada: 'RTX 40 Ada',
    ampere: 'RTX 30 Ampere',
  };
  const modeLabels = {
    single: { en: 'Single Thread (C=1)', de: 'Single Thread (C=1)' },
    single_agent: { en: 'Single Agent (C=1 to 2)', de: 'Einzelner Agent (C=1 bis 2)' },
    multi_agent: { en: 'Parallel Agents (C=2 to 4)', de: 'Parallele Agenten (C=2 bis 4)' },
  };

  const profileSummary = {
    en: `NVIDIA ${q.vramGb} GB VRAM (${archLabels[q.nvidiaArch]}) · ${q.systemRamGb} GB RAM · ${
      q.pcieGen === 'gen3' ? 'PCIe Gen3' : 'PCIe Gen4/5'
    } · ${modeLabels[q.concurrency].en}`,
    de: `NVIDIA ${q.vramGb} GB VRAM (${archLabels[q.nvidiaArch]}) · ${q.systemRamGb} GB RAM · ${
      q.pcieGen === 'gen3' ? 'PCIe Gen3' : 'PCIe Gen4/5'
    } · ${modeLabels[q.concurrency].de}`,
  };

  let primary: StackOption;
  const alternatives: StackOption[] = [];

  // ---- TIER: 8 GB VRAM ----
  if (q.vramGb === 8) {
    const qwen8 = optQwen4Strata8GB();
    const mistral8 = optMistralStrata8GB(q.systemRamGb);
    const glimmer8 = optGlimmerLlama8GB();

    if (multi) {
      // Honest multi-slot on 8 GB: llama.cpp / NInfer light 2-slot or serialize
      primary = {
        id: '8gb-multi-honest',
        roleLabel: { en: 'Best Honest 8 GB Multi-Slot Option (Cap at C=2)', de: 'Ehrlichste 8-GB-Multi-Slot-Option (auf C=2 begrenzen)' },
        modelName: 'Qwen 4 35B A3B',
        modelLicense: 'Apache 2.0',
        quantPack: q.systemRamGb >= 32 ? 'OrbitQuant STQ-4.5bit + disk PLE (int8 KV, 2x32K)' : 'Compact / UD-IQ4_XS (llama.cpp --parallel 2)',
        engine: q.systemRamGb >= 32 ? ENGINES.ninfer : ENGINES.llamacpp,
        evidence: 'architecture_fit',
        evidenceNote: {
          en: 'Derived from 8 GB physical floor + 12 GB multi-stream NInfer runs (C=4 requires 12 GB+)',
          de: 'Abgeleitet aus 8-GB-Grenzwerten + 12-GB-NInfer-Messungen (echtes C=4 braucht 12 GB+)',
        },
        decodeSpeed: { en: q.systemRamGb >= 32 ? '~55 to 85 tok/s agg (C=2)' : '~25 to 45 tok/s agg (C=2)', de: q.systemRamGb >= 32 ? '~55 bis 85 tok/s gesamt (C=2)' : '~25 bis 45 tok/s gesamt (C=2)' },
        perStreamSpeed: { en: q.systemRamGb >= 32 ? '~28 to 42 tok/s/stream' : '~13 to 22 tok/s/stream', de: q.systemRamGb >= 32 ? '~28 bis 42 tok/s pro Stream' : '~13 bis 22 tok/s pro Stream' },
        prefillOrTtft: { en: 'Multi-slot prefix caching stays intact (no KV wipe)', de: 'Multi-Slot-Prefix-Cache bleibt erhalten (kein KV-Reset)' },
        contextCeiling: { en: '2x32K (64K agg; step up to 12 GB for C=4)', de: '2x32K (64K gesamt; für C=4 auf 12 GB wechseln)' },
        memoryBehavior: { en: '8 GB VRAM is tight for C=4; keep C=2 or serialize subagents', de: '8 GB VRAM sind zu eng für C=4; bleib bei C=2 oder serialisiere' },
        qualityAnchor: { en: 'KL 0.033 (STQ-4.5bit) · 93 to 95% HumanEval', de: 'KL 0,033 (STQ-4.5bit) · 93 bis 95 % HumanEval' },
        verdict: {
          en: 'Be honest about 8 GB VRAM: Strata is fast for C=1 (97 tok/s Qwen 4, 60 tok/s Mistral 5 Nano), but true 4-stream parallel agents start cleanly at 12 GB VRAM. On 8 GB, cap concurrency to 2 slots in NInfer or llama.cpp, or run subagents sequentially.',
          de: 'Ehrliche Ansage zu 8 GB VRAM: Im Einzelbetrieb (C=1) sind 8 GB überraschend stark (97 tok/s Qwen 4, 60 tok/s Mistral 5 Nano), aber echte 4 parallele Agenten starten sauber erst ab 12 GB VRAM. Auf 8 GB begrenze auf 2 Slots in NInfer/llama.cpp oder lass Subagents nacheinander laufen.',
        },
        command: q.systemRamGb >= 32
          ? `ninfer-serve ~/models/Qwen4-35B-A3B-OrbitQuant-STQ-4.5bit-ninferall-v4.ninfer \\\n  --ngram-table ~/models/Qwen4-35B-A3B-ngram-table-IQ4_NL-ninfer-v3.ninfer --ngram-residency disk \\\n  --max-context 32768 --max-concurrency 2 --kv-dtype int8 \\\n  --expert-residency host --expert-host-mib 19456 --host 127.0.0.1 --port 8080`
          : `llama-server -m ~/models/Qwen4-35B-A3B-UD-IQ4_XS.gguf \\\n  --load-mode mmap -ot per_layer_token_embd=CPU -fa on -ctk q8_0 -ctv q8_0 \\\n  --ctx-size 32768 --parallel 2 --cache-ram 2048 --port 8080`,
        commandNotes: {
          en: 'If you serialize subagents to C=1 instead, Strata Compact v3 (97 tok/s) or Mistral 5 Nano IQ2_S (60 tok/s on 32 GB RAM) finishes many loops faster.',
          de: 'Wenn du Subagents stattdessen nacheinander (C=1) laufen lässt, sind Strata Compact v3 (97 tok/s) oder Mistral 5 Nano IQ2_S (60 tok/s ab 32 GB RAM) oft insgesamt schneller fertig.',
        },
        harnessPairing: {
          en: 'Vanilla Pi (C=1 sequential) or Oh My Pi with max 2 concurrent workers.',
          de: 'Vanilla Pi (C=1 seriell) oder Oh My Pi mit maximal 2 parallelen Workern.',
        },
      };
      alternatives.push(q.systemRamGb >= 32 ? mistral8 : qwen8, glimmer8);
    } else if (q.goal === 'personal_long_ctx' || (q.goal === 'coding' && q.systemRamGb >= 32)) {
      primary = q.systemRamGb >= 32 ? mistral8 : qwen8;
      alternatives.push(q.systemRamGb >= 32 ? qwen8 : mistral8, glimmer8);
    } else if (q.goal === 'vision_gui') {
      primary = glimmer8;
      alternatives.push(qwen8, mistral8);
    } else {
      primary = qwen8;
      alternatives.push(mistral8, glimmer8);
    }
  }
  // ---- TIER: 10 GB VRAM ----
  else if (q.vramGb === 10) {
    const glimmer10 = optGlimmer10GB();
    const mistral10Lossless: StackOption = {
      id: 'mistral-10gb-lossless',
      roleLabel: { en: 'Bit-Exact Lossless 95B Floor (Clears 8.5 GiB!)', de: 'Bitgenau verlustfreies 95B (über der 8,5-GiB-Grenze!)' },
      modelName: 'Mistral 5 Nano (95B-A7B)',
      modelLicense: 'Mistral 5 Open-Weight',
      quantPack: q.systemRamGb >= 64 ? 'NInfer-all MXFP4 (lossless, 128K)' : 'Strata 0.2.42 GSQ-RCO-IQ3_S (37.2 GiB)',
      engine: multi || q.systemRamGb >= 64 ? ENGINES.ninfer : ENGINES.strata,
      evidence: 'architecture_fit',
      evidenceNote: {
        en: 'Architecture fit for 10 GB GPU (physical 10 GB RTX 3080 measured on Muse Glimmer 1.5 at 70.4 tok/s)',
        de: 'Architektur-Fit für 10-GB-GPU (echte 10-GB-RTX-3080 auf Muse Glimmer 1.5 bei 70,4 tok/s gemessen)',
      },
      decodeSpeed: q.systemRamGb >= 64
        ? { en: '~45 to 50 tok/s bit-exact lossless (NInfer)', de: '~45 bis 50 tok/s bitgenau verlustfrei (NInfer)' }
        : { en: '~60 to 85 tok/s (Strata IQ3_S/IQ2_S)', de: '~60 bis 85 tok/s (Strata IQ3_S/IQ2_S)' },
      prefillOrTtft: { en: '~1,100 to 2,000 tok/s prefill', de: '~1.100 bis 2.000 tok/s Einlesen' },
      contextCeiling: { en: '128K to 256K context', de: '128K bis 256K Kontext' },
      memoryBehavior: { en: '10 GB VRAM clears the 8.5 GiB lossless MXFP4 minimum', de: '10 GB VRAM liegen über dem 8,5-GiB-Minimum für verlustfreies MXFP4' },
      qualityAnchor: { en: 'KL 0.0000 (MXFP4) · 97.6% HE · 97.8% AIME', de: 'KL 0,0000 (MXFP4) · 97,6 % HE · 97,8 % AIME' },
      verdict: {
        en: '10 GB VRAM clears NInfer’s 8.5 GiB lossless MXFP4 minimum cleanly. Pair with 64 GB RAM for bit-exact MXFP4, or run Strata IQ3_S/IQ2_S on 32 GB RAM.',
        de: '10 GB VRAM liegen sauber über dem 8,5-GiB-Minimum von NInfer für verlustfreies MXFP4. Mit 64 GB RAM läuft bitgenaues MXFP4, mit 32 GB RAM Strata IQ3_S/IQ2_S.',
      },
      command: multi || q.systemRamGb >= 64
        ? `ninfer-serve ~/models/NemoChonk-Nano-95B-A7B-Preview-MXFP4-ninferall-v4.ninfer \\\n  --host 127.0.0.1 --port 8080 --max-context 131072 --max-concurrency ${multi ? '2' : '1'} --kv-dtype fp8`
        : `strata launch --family nemochonk --model GSQ-RCO-IQ3_S --context 128k --mtp on`,
      commandNotes: { en: 'Need C=2 to 4 on 32 GB RAM? Use NInfer OrbitQuant STQ-2.5bit.', de: 'Für C=2 bis 4 auf 32 GB RAM nimm NInfer OrbitQuant STQ-2.5bit.' },
      harnessPairing: { en: 'Hermes Agent or OpenClaw (NInfer for multi-slot).', de: 'Hermes Agent oder OpenClaw (NInfer für Multi-Slot).' },
    };

    if (q.goal === 'personal_long_ctx' && q.systemRamGb >= 32 && q.pcieGen !== 'gen3') {
      primary = mistral10Lossless;
      alternatives.push(glimmer10, optQwen4NInferMulti(10, q.nvidiaArch));
    } else if (q.goal === 'fast_subagents' && q.systemRamGb >= 32) {
      primary = optQwen4NInferMulti(10, q.nvidiaArch);
      alternatives.push(glimmer10, mistral10Lossless);
    } else {
      primary = glimmer10;
      alternatives.push(mistral10Lossless, optQwen4NInferMulti(10, q.nvidiaArch));
    }
  }
  // ---- TIER: 12 GB VRAM (PRIMARY LAB BASELINE) ----
  else if (q.vramGb === 12) {
    const glimmerC1 = optGlimmer12GBSingle(q.nvidiaArch);
    const glimmerC2 = optGlimmer12GBMultiC2();
    const glimmerC4 = optGlimmer12GBMultiC4();
    const mistralMulti = optMistral12GBMulti(q.systemRamGb, q.pcieGen);
    const mistralSingle = optMistral12GBSingle(q.systemRamGb, q.nvidiaArch);
    const qwenFast =
      q.nvidiaArch === 'blackwell'
        ? optQwen4BasaltBlackwell(12, multi)
        : optQwen4NInferMulti(12, q.nvidiaArch);

    if (q.systemRamGb === 16) {
      // 16 GB RAM on 12 GB GPU: VRAM-resident dense Glimmer 1.5 dominates!
      primary = multi ? glimmerC4 : singleAgent ? glimmerC2 : glimmerC1;
      alternatives.push(
        multi ? glimmerC2 : glimmerC4,
        mistralSingle,
        optQwen4Strata8GB()
      );
    } else if (q.goal === 'fast_subagents') {
      primary = qwenFast;
      alternatives.push(multi ? glimmerC4 : glimmerC1, mistralMulti);
    } else if (q.goal === 'personal_long_ctx') {
      if (q.pcieGen === 'gen3' && q.systemRamGb <= 32 && multi) {
        // Explicit Gen3 override advice: keep Mistral as alt or warn clearly, put Glimmer if latency matters
        primary = mistralMulti;
        alternatives.push(glimmerC4, qwenFast);
      } else {
        primary = multi || singleAgent ? mistralMulti : mistralSingle;
        alternatives.push(multi ? glimmerC4 : glimmerC1, qwenFast);
      }
    } else if (q.goal === 'vision_gui') {
      primary = multi ? glimmerC2 : glimmerC1;
      alternatives.push(glimmerC4, mistralMulti);
    } else {
      // Coding default on 12 GB + 32/64 GB RAM
      if (multi) {
        primary = glimmerC4;
        alternatives.push(mistralMulti, glimmerC2, qwenFast);
      } else if (singleAgent) {
        primary = glimmerC2;
        alternatives.push(glimmerC4, mistralMulti, qwenFast);
      } else {
        primary = glimmerC1;
        alternatives.push(mistralSingle, glimmerC4, qwenFast);
      }
    }
  }
  // ---- TIER: 16 GB VRAM ----
  else if (q.vramGb === 16) {
    const isBw = q.nvidiaArch === 'blackwell';
    const glimmerBasalt = optGlimmer16GBBasalt(multi);
    const glimmerNInfer = optGlimmer16GBNInferMulti();
    const emberSingle = optGlimmer16GBEmberSingle();
    const mistral16 = optMistral16GB(q.systemRamGb, q.nvidiaArch, multi || singleAgent);
    const qwen16 = isBw ? optQwen4BasaltBlackwell(16, multi) : optQwen4NInferMulti(16, q.nvidiaArch);

    if (q.goal === 'fast_subagents') {
      primary = qwen16;
      alternatives.push(glimmerNInfer, isBw ? glimmerBasalt : mistral16);
    } else if (q.goal === 'personal_long_ctx' && q.systemRamGb >= 32) {
      primary = mistral16;
      alternatives.push(isBw ? glimmerBasalt : glimmerNInfer, qwen16);
    } else if (q.goal === 'vision_gui') {
      primary = isBw ? glimmerBasalt : glimmerNInfer;
      alternatives.push(isBw ? glimmerNInfer : mistral16, qwen16);
    } else {
      // Coding on 16 GB
      if (multi) {
        primary = glimmerNInfer;
        alternatives.push(isBw ? glimmerBasalt : mistral16, mistral16, qwen16);
      } else if (isBw) {
        primary = glimmerBasalt;
        alternatives.push(glimmerNInfer, emberSingle, mistral16);
      } else {
        primary = glimmerNInfer;
        alternatives.push(mistral16, qwen16);
      }
    }
  }
  // ---- TIER: 24 GB VRAM ----
  else if (q.vramGb === 24) {
    const glimmer24 = optGlimmer24GB(q.nvidiaArch, multi);
    const mistral24 = optMistral24GB(q.nvidiaArch, q.systemRamGb, multi || singleAgent);
    const qwen24 =
      q.nvidiaArch === 'blackwell'
        ? optQwen4BasaltBlackwell(24, multi)
        : optQwen4NInferMulti(24, q.nvidiaArch);

    if (q.goal === 'personal_long_ctx') {
      primary = mistral24;
      alternatives.push(glimmer24, qwen24);
    } else if (q.goal === 'fast_subagents') {
      primary = qwen24;
      alternatives.push(glimmer24, mistral24);
    } else {
      primary = glimmer24;
      alternatives.push(mistral24, qwen24);
    }
  }
  // ---- TIER: 32 GB VRAM ----
  else if (q.vramGb === 32) {
    const glimmer32 = optGlimmer32GB(multi);
    const mistral32 = optMistral32GB(q.systemRamGb, multi);
    const qwen32 = optQwen4BasaltBlackwell(32, multi);

    if (q.goal === 'personal_long_ctx') {
      primary = mistral32;
      alternatives.push(glimmer32, qwen32);
    } else if (q.goal === 'fast_subagents') {
      primary = qwen32;
      alternatives.push(glimmer32, mistral32);
    } else {
      primary = glimmer32;
      alternatives.push(mistral32, qwen32);
    }
  }
  // ---- TIER: 48-96 GB WORKSTATION ----
  else {
    primary = optWorkstation96GB(q.goal, multi);
    alternatives.push(
      optMistral32GB(128, multi),
      optGlimmer32GB(multi)
    );
  }

  // Deduplicate alternatives against primary id
  const seen = new Set<string>([primary.id]);
  const dedupedAlts = alternatives.filter((a) => {
    if (seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  });

  return {
    profileSummary,
    primary,
    cliGuide: buildCliGuide(primary, q),
    alternatives: dedupedAlts.slice(0, 3),
    traps: buildTraps(q, primary),
    upgradeRoi: buildUpgradeRoi(q),
    agentStackTip: makeHarnessTip(q),
  };
}
