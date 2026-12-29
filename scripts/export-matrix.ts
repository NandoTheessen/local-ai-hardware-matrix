import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  AGENT_HARNESS_ROWS,
  CONCURRENCY_SCALING_ROWS,
  EMBER_TRAP_COMPARISON,
  QUALITY_LADDER_ROWS,
  TIER_MATRIX_ROWS,
} from '../src/data/benchmarkData';
import { ENGINES, resolveRecommendation } from '../src/data/recommendations';
import { HardwareQuery } from '../src/data/types';

const CANONICAL_PROFILES: { id: string; query: HardwareQuery }[] = [
  {
    id: 'nvidia_8gb_16ram_single',
    query: { platform: 'nvidia', nvidiaArch: 'ampere', vramGb: 8, systemRamGb: 16, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'nvidia_8gb_32ram_single',
    query: { platform: 'nvidia', nvidiaArch: 'ampere', vramGb: 8, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'personal_long_ctx' },
  },
  {
    id: 'nvidia_10gb_32ram_single',
    query: { platform: 'nvidia', nvidiaArch: 'ampere', vramGb: 10, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'nvidia_12gb_32ram_single',
    query: { platform: 'nvidia', nvidiaArch: 'blackwell', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'nvidia_12gb_32ram_multi_coding',
    query: { platform: 'nvidia', nvidiaArch: 'ada', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'multi_agent', goal: 'coding' },
  },
  {
    id: 'nvidia_12gb_32ram_multi_longctx',
    query: { platform: 'nvidia', nvidiaArch: 'ada', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'multi_agent', goal: 'personal_long_ctx' },
  },
  {
    id: 'nvidia_12gb_64ram_multi_longctx',
    query: { platform: 'nvidia', nvidiaArch: 'blackwell', vramGb: 12, systemRamGb: 64, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'multi_agent', goal: 'personal_long_ctx' },
  },
  {
    id: 'nvidia_16gb_bw_single_coding',
    query: { platform: 'nvidia', nvidiaArch: 'blackwell', vramGb: 16, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'nvidia_16gb_bw_multi_coding',
    query: { platform: 'nvidia', nvidiaArch: 'blackwell', vramGb: 16, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'multi_agent', goal: 'coding' },
  },
  {
    id: 'nvidia_24gb_ampere_single',
    query: { platform: 'nvidia', nvidiaArch: 'ampere', vramGb: 24, systemRamGb: 64, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'nvidia_24gb_ada_longctx',
    query: { platform: 'nvidia', nvidiaArch: 'ada', vramGb: 24, systemRamGb: 64, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'personal_long_ctx' },
  },
  {
    id: 'nvidia_32gb_bw_single',
    query: { platform: 'nvidia', nvidiaArch: 'blackwell', vramGb: 32, systemRamGb: 64, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'nvidia_96gb_multi',
    query: { platform: 'nvidia', nvidiaArch: 'blackwell', vramGb: 96, systemRamGb: 128, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'multi_agent', goal: 'coding' },
  },
  {
    id: 'apple_32gb_single',
    query: { platform: 'apple', nvidiaArch: 'blackwell', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'apple_48gb_single',
    query: { platform: 'apple', nvidiaArch: 'blackwell', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 48, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'apple_64gb_single',
    query: { platform: 'apple', nvidiaArch: 'blackwell', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 64, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'personal_long_ctx' },
  },
  {
    id: 'apple_128gb_single',
    query: { platform: 'apple', nvidiaArch: 'blackwell', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 128, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'amd_workstation_32gb',
    query: { platform: 'amd_intel', nvidiaArch: 'blackwell', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
  },
  {
    id: 'amd_strix_halo_128gb',
    query: { platform: 'amd_intel', nvidiaArch: 'blackwell', vramGb: 12, systemRamGb: 32, pcieGen: 'gen4_5', appleRamGb: 32, amdIntelTier: 'unified_128', concurrency: 'single', goal: 'personal_long_ctx' },
  },
];

const payload = {
  schemaVersion: '1.0.0',
  generatedAt: '2026-12-29',
  author: 'Nando Theessen',
  newsletters: {
    en: 'https://nandoonai.substack.com',
    de: 'https://nandoonki.substack.com',
  },
  engines: ENGINES,
  tierMatrix: TIER_MATRIX_ROWS,
  concurrencyScaling: CONCURRENCY_SCALING_ROWS,
  emberSingleSlotTrap: EMBER_TRAP_COMPARISON,
  qualityLadder: QUALITY_LADDER_ROWS,
  agentHarnesses: AGENT_HARNESS_ROWS,
  canonicalRecommendations: Object.fromEntries(
    CANONICAL_PROFILES.map((p) => [p.id, resolveRecommendation(p.query)])
  ),
};

const outPath = join(import.meta.dir, '..', 'data', 'matrix.json');
writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(`Exported ${outPath} (${CANONICAL_PROFILES.length} canonical profiles)`);
