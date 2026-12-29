import { describe, expect, it } from 'vitest';
import { UI_STRINGS } from '../i18n/translations';
import { resolveRecommendation } from './recommendations';
import {
  AmdIntelTier,
  AppleRam,
  ConcurrencyMode,
  HardwareQuery,
  NvidiaArch,
  NvidiaVram,
  PcieGen,
  SystemRam,
  WorkloadGoal,
} from './types';

const CONCURRENCIES: ConcurrencyMode[] = ['single', 'single_agent', 'multi_agent'];
const GOALS: WorkloadGoal[] = ['coding', 'personal_long_ctx', 'fast_subagents', 'vision_gui'];
const VRAM_TIERS: NvidiaVram[] = [8, 10, 12, 16, 24, 32, 96];
const RAM_TIERS: SystemRam[] = [16, 32, 64, 128];
const ARCHS: NvidiaArch[] = ['blackwell', 'ada', 'ampere'];
const PCIE: PcieGen[] = ['gen4_5', 'gen3'];
const APPLE_RAMS: AppleRam[] = [32, 48, 64, 128, 256];
const AMD_TIERS: AmdIntelTier[] = ['discrete_12_16', 'workstation_32', 'unified_128'];

const BASE_QUERY: HardwareQuery = {
  platform: 'nvidia',
  nvidiaArch: 'blackwell',
  vramGb: 12,
  systemRamGb: 32,
  pcieGen: 'gen4_5',
  appleRamGb: 48,
  amdIntelTier: 'workstation_32',
  concurrency: 'multi_agent',
  goal: 'coding',
};

const GERMAN_BAN_REGEX =
  /(kipp(t|en|te)|klippe|abknick|auf echter hardware|liegt (auch )?(im|oben)|hier auf der seite|messe .* durch|parallel bremst|nachladen|sauber durch|vorraten|sind dicht|dichte(s|n|m)? (modell|30b|coding|gewichte|muse))/i;

function assertValidResult(q: HardwareQuery) {
  const res = resolveRecommendation(q);
  expect(res.profileSummary.en.length).toBeGreaterThan(5);
  expect(res.profileSummary.de.length).toBeGreaterThan(5);
  expect(res.primary.modelName.length).toBeGreaterThan(3);
  expect(res.primary.command.length).toBeGreaterThan(10);
  expect(res.primary.verdict.en.length).toBeGreaterThan(20);
  expect(res.primary.verdict.de.length).toBeGreaterThan(20);
  expect(res.upgradeRoi.headline.en.length).toBeGreaterThan(5);
  expect(res.upgradeRoi.headline.de.length).toBeGreaterThan(5);

  // Verify 4-step CLI setup guide for every setup
  expect(res.cliGuide.installTitle.en.length).toBeGreaterThan(4);
  expect(res.cliGuide.installTitle.de.length).toBeGreaterThan(4);
  expect(res.cliGuide.installCmd.length).toBeGreaterThan(8);
  expect(res.cliGuide.downloadTitle.en.length).toBeGreaterThan(4);
  expect(res.cliGuide.downloadTitle.de.length).toBeGreaterThan(4);
  expect(res.cliGuide.downloadCmd.length).toBeGreaterThan(8);
  expect(res.cliGuide.serveTitle.en.length).toBeGreaterThan(4);
  expect(res.cliGuide.serveTitle.de.length).toBeGreaterThan(4);
  expect(res.cliGuide.serveCmd.length).toBeGreaterThan(10);
  expect(res.cliGuide.connectTitle.en.length).toBeGreaterThan(4);
  expect(res.cliGuide.connectTitle.de.length).toBeGreaterThan(4);
  expect(res.cliGuide.connectCmd.length).toBeGreaterThan(10);

  // Verify serveCmd never passes bare WaveCut/ HF repo strings directly to ninfer-serve
  expect(res.cliGuide.serveCmd).not.toMatch(/ninfer-serve\s+WaveCut\//);

  // Verify engine-to-command alignment for primary CLI workbench
  if (res.primary.engine.name === 'NInfer-all') {
    expect(res.cliGuide.serveCmd).toContain('ninfer-serve ~/models/');
    expect(res.cliGuide.downloadCmd).toContain('--local-dir ~/models');
  } else if (res.primary.engine.name === 'Basalt' || res.primary.engine.name === 'Basalt-RTX40') {
    expect(res.cliGuide.serveCmd).toContain('basalt serve ~/models/');
    expect(res.cliGuide.downloadCmd).toContain('--local-dir ~/models');
  } else if (res.primary.engine.name === 'Strata') {
    expect(res.cliGuide.serveCmd).toContain('strata launch');
  } else if (res.primary.engine.name === 'llama.cpp') {
    expect(res.cliGuide.serveCmd).toContain('llama-server -m ~/models/');
  } else if (res.primary.engine.name === 'mlx-lm / oMLX') {
    expect(res.cliGuide.serveCmd).toContain('mlx_lm.server');
  } else if (res.primary.engine.name === 'vLLM / SGLang') {
    expect(res.cliGuide.serveCmd).toContain('vllm serve');
  }

  // Enforce VOICE.md zero em-dash and zero simulated-cap discipline across all copy (primary + alternatives)
  const texts = [
    res.profileSummary.en,
    res.profileSummary.de,
    res.primary.evidenceNote.en,
    res.primary.evidenceNote.de,
    res.primary.verdict.en,
    res.primary.verdict.de,
    res.primary.commandNotes.en,
    res.primary.commandNotes.de,
    ...res.alternatives.flatMap((a) => [
      a.evidenceNote.en,
      a.evidenceNote.de,
      a.verdict.en,
      a.verdict.de,
      a.commandNotes.en,
      a.commandNotes.de,
    ]),
    res.upgradeRoi.headline.en,
    res.upgradeRoi.headline.de,
    res.upgradeRoi.detail.en,
    res.upgradeRoi.detail.de,
    res.agentStackTip.en,
    res.agentStackTip.de,
    res.cliGuide.installTitle.en,
    res.cliGuide.installTitle.de,
    res.cliGuide.downloadTitle.en,
    res.cliGuide.downloadTitle.de,
    res.cliGuide.serveTitle.en,
    res.cliGuide.serveTitle.de,
    res.cliGuide.connectTitle.en,
    res.cliGuide.connectTitle.de,
    ...res.traps.flatMap((t) => [t.title.en, t.title.de, t.body.en, t.body.de]),
  ];
  for (const txt of texts) {
    expect(txt).not.toContain('—');
    expect(txt.toLowerCase()).not.toMatch(
      /simulat|simuliert|ballast|synthetic|12gcap|artificially capped|vram cap|ram cap|59\.7/,
    );
  }

  // Enforce GERMAN_GLOSSARY.md hard ban list on all German strings
  const deTexts = [
    res.profileSummary.de,
    res.primary.roleLabel.de,
    res.primary.verdict.de,
    res.primary.commandNotes.de,
    res.upgradeRoi.headline.de,
    res.upgradeRoi.detail.de,
    res.agentStackTip.de,
    res.cliGuide.installTitle.de,
    res.cliGuide.downloadTitle.de,
    res.cliGuide.serveTitle.de,
    res.cliGuide.connectTitle.de,
    ...res.traps.flatMap((t) => [t.title.de, t.body.de]),
  ];
  for (const txt of deTexts) {
    expect(txt).not.toMatch(GERMAN_BAN_REGEX);
  }

  // Never show 32 GB+ VRAM upgrade copy on GPUs with < 32 GB VRAM
  if (q.platform === 'nvidia' && q.vramGb < 32) {
    expect(res.upgradeRoi.detail.en).not.toContain('32 GB+ VRAM');
    expect(res.upgradeRoi.detail.de).not.toContain('32 GB+ VRAM');
  }
  // Never mention Ember on non-16GB+ Blackwell hardware
  if (q.platform !== 'nvidia' || q.vramGb < 16 || q.nvidiaArch !== 'blackwell') {
    expect(res.agentStackTip.en).not.toContain('Ember');
    expect(res.agentStackTip.de).not.toContain('Ember');
  }
}

describe('Local AI Hardware Recommendation Engine', () => {
  it('resolves every NVIDIA tier x RAM x arch x PCIe x concurrency x goal cleanly', () => {
    let count = 0;
    for (const vramGb of VRAM_TIERS) {
      for (const systemRamGb of RAM_TIERS) {
        for (const nvidiaArch of ARCHS) {
          for (const pcieGen of PCIE) {
            for (const concurrency of CONCURRENCIES) {
              for (const goal of GOALS) {
                assertValidResult({
                  ...BASE_QUERY,
                  platform: 'nvidia',
                  vramGb,
                  systemRamGb,
                  nvidiaArch,
                  pcieGen,
                  concurrency,
                  goal,
                });
                count++;
              }
            }
          }
        }
      }
    }
    expect(count).toBe(
      VRAM_TIERS.length *
        RAM_TIERS.length *
        ARCHS.length *
        PCIE.length *
        CONCURRENCIES.length *
        GOALS.length,
    );
  });

  it('resolves every Apple Silicon tier x concurrency x goal cleanly', () => {
    for (const appleRamGb of APPLE_RAMS) {
      for (const concurrency of CONCURRENCIES) {
        for (const goal of GOALS) {
          assertValidResult({
            ...BASE_QUERY,
            platform: 'apple',
            appleRamGb,
            concurrency,
            goal,
          });
        }
      }
    }
  });

  it('resolves every AMD/Intel tier x concurrency x goal cleanly', () => {
    for (const amdIntelTier of AMD_TIERS) {
      for (const concurrency of CONCURRENCIES) {
        for (const goal of GOALS) {
          assertValidResult({
            ...BASE_QUERY,
            platform: 'amd_intel',
            amdIntelTier,
            concurrency,
            goal,
          });
        }
      }
    }
  });

  it('tailors NInfer-all CUDA build to GPU generation (CUDA 13.4 Blackwell vs CUDA 12.9 Ada/Ampere)', () => {
    const bw = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      nvidiaArch: 'blackwell',
      vramGb: 12,
      systemRamGb: 32,
      concurrency: 'multi_agent',
      goal: 'coding',
    });
    expect(bw.cliGuide.installCmd).toContain('cuda13.4-sm75-80-86-89-120a');

    const ada = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      nvidiaArch: 'ada',
      vramGb: 12,
      systemRamGb: 32,
      concurrency: 'multi_agent',
      goal: 'coding',
    });
    expect(ada.cliGuide.installCmd).toContain('cuda12.9-sm60-61-70-75-80-86-89');
  });

  it('gives macOS brew install for llama.cpp on 48 GB Mac and Strata vision toggle on vision goal', () => {
    const mac = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'apple',
      appleRamGb: 48,
      concurrency: 'single',
      goal: 'coding',
    });
    expect(mac.cliGuide.installCmd).toBe('brew install llama.cpp');
    expect(mac.cliGuide.downloadCmd).toContain('unsloth/Qwen4-35B-A3B-GGUF');

    const vision3090 = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      nvidiaArch: 'ampere',
      vramGb: 24,
      systemRamGb: 32,
      concurrency: 'single',
      goal: 'vision_gui',
    });
    expect(vision3090.cliGuide.serveCmd).toContain('--vision on');
  });

  it('flags Ember v2.2.0 KV eviction trap on 16 GB Blackwell multi-agent mode', () => {
    const res = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      nvidiaArch: 'blackwell',
      vramGb: 16,
      systemRamGb: 32,
      concurrency: 'multi_agent',
      goal: 'coding',
    });
    expect(res.primary.engine.multiSlotSafe).toBe(true);
    expect(res.traps.some((t) => t.id === 'ember-kv-eviction')).toBe(true);
  });

  it('never recommends Strata for multi-agent Mistral 5 Nano', () => {
    const res = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      vramGb: 12,
      systemRamGb: 32,
      concurrency: 'multi_agent',
      goal: 'personal_long_ctx',
    });
    expect(res.primary.engine.name).not.toBe('Strata');
    expect(res.primary.engine.multiSlotSafe).toBe(true);
    expect(res.traps.some((t) => t.id === 'strata-parallel-max-1')).toBe(true);
  });

  it('recommends 32 GB Mac zero-swap dense model and warns about macOS wired cap', () => {
    const res = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'apple',
      appleRamGb: 32,
      concurrency: 'single',
      goal: 'coding',
    });
    expect(res.primary.modelName).toContain('Muse Glimmer');
    expect(res.traps.some((t) => t.id === 'mac-32gb-wired-cap')).toBe(true);
  });

  it('surfaces PCIe Gen3 warning on Gen3 12 GB boards', () => {
    const res = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      vramGb: 12,
      systemRamGb: 32,
      pcieGen: 'gen3',
      concurrency: 'multi_agent',
      goal: 'personal_long_ctx',
    });
    expect(res.traps.some((t) => t.id === 'pcie-gen3-moe')).toBe(true);
  });

  it('surfaces newly measured physical 8 GB, 12 GB Blackwell, and 16 GB RTX 5080 benchmarks', () => {
    const r8 = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      nvidiaArch: 'ampere',
      vramGb: 8,
      systemRamGb: 32,
      concurrency: 'single',
      goal: 'personal_long_ctx',
    });
    expect(r8.primary.evidence).toBe('measured');
    expect(r8.primary.decodeSpeed.en).toContain('66.8');
    expect(r8.traps.some((t) => t.id === 'dense-30b-8gb-boundary')).toBe(true);

    const r12qwen = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      nvidiaArch: 'blackwell',
      vramGb: 12,
      systemRamGb: 32,
      concurrency: 'multi_agent',
      goal: 'fast_subagents',
    });
    expect(r12qwen.primary.evidence).toBe('measured');
    expect(r12qwen.primary.decodeSpeed.en).toContain('316.0');

    const r16glimmer = resolveRecommendation({
      ...BASE_QUERY,
      platform: 'nvidia',
      nvidiaArch: 'blackwell',
      vramGb: 16,
      systemRamGb: 64,
      concurrency: 'single',
      goal: 'coding',
    });
    expect(r16glimmer.primary.evidence).toBe('measured');
    expect(r16glimmer.primary.decodeSpeed.en).toContain('406.7');
  });

  it('has complete EN/DE translation parity with zero em-dashes and zero banned German words', () => {
    const enKeys = Object.keys(UI_STRINGS.en).sort();
    const deKeys = Object.keys(UI_STRINGS.de).sort();
    expect(deKeys).toEqual(enKeys);
    for (const key of enKeys) {
      expect(UI_STRINGS.en[key]).not.toContain('—');
      expect(UI_STRINGS.de[key]).not.toContain('—');
      expect(UI_STRINGS.de[key]).not.toMatch(GERMAN_BAN_REGEX);
    }
  });
});
