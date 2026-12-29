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
  // Enforce VOICE.md zero em-dash discipline across all bilingual copy
  const texts = [
    res.profileSummary.en,
    res.profileSummary.de,
    res.primary.verdict.en,
    res.primary.verdict.de,
    res.primary.commandNotes.en,
    res.primary.commandNotes.de,
    res.upgradeRoi.headline.en,
    res.upgradeRoi.headline.de,
    res.upgradeRoi.detail.en,
    res.upgradeRoi.detail.de,
    res.agentStackTip.en,
    res.agentStackTip.de,
    ...res.traps.flatMap((t) => [t.title.en, t.title.de, t.body.en, t.body.de]),
  ];
  for (const txt of texts) {
    expect(txt).not.toContain('—');
    expect(txt.toLowerCase()).not.toMatch(/simulat|simuliert|ballast|synthetic|12gcap|artificially capped|vram cap|ram cap|59\.7/);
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
    expect(count).toBe(VRAM_TIERS.length * RAM_TIERS.length * ARCHS.length * PCIE.length * CONCURRENCIES.length * GOALS.length);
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

  it('has complete EN/DE translation parity with zero em-dashes', () => {
    const enKeys = Object.keys(UI_STRINGS.en).sort();
    const deKeys = Object.keys(UI_STRINGS.de).sort();
    expect(deKeys).toEqual(enKeys);
    for (const key of enKeys) {
      expect(UI_STRINGS.en[key]).not.toContain('—');
      expect(UI_STRINGS.de[key]).not.toContain('—');
    }
  });
});
