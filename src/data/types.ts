export type Lang = 'en' | 'de';

export interface BiText {
  en: string;
  de: string;
}

export type Platform = 'nvidia' | 'apple' | 'amd_intel';

export type NvidiaArch = 'blackwell' | 'ada' | 'ampere';

export type NvidiaVram = 8 | 10 | 12 | 16 | 24 | 32 | 96;

export type SystemRam = 16 | 32 | 64 | 128;

export type AppleRam = 32 | 48 | 64 | 128 | 256;

export type AmdIntelTier = 'discrete_12_16' | 'workstation_32' | 'unified_128';

export type PcieGen = 'gen4_5' | 'gen3';

export type ConcurrencyMode = 'single' | 'single_agent' | 'multi_agent';

export type WorkloadGoal = 'coding' | 'personal_long_ctx' | 'fast_subagents' | 'vision_gui';

export type EvidenceTier = 'measured' | 'verified_ref' | 'architecture_fit';

export interface HardwareQuery {
  platform: Platform;
  nvidiaArch: NvidiaArch;
  vramGb: NvidiaVram;
  systemRamGb: SystemRam;
  pcieGen: PcieGen;
  appleRamGb: AppleRam;
  amdIntelTier: AmdIntelTier;
  concurrency: ConcurrencyMode;
  goal: WorkloadGoal;
}

export interface EngineLink {
  name: string;
  url: string;
  multiSlotSafe: boolean;
}

export interface StackOption {
  id: string;
  roleLabel: BiText;
  modelName: string;
  modelLicense: string;
  quantPack: string;
  engine: EngineLink;
  evidence: EvidenceTier;
  evidenceNote: BiText;
  decodeSpeed: BiText;
  perStreamSpeed?: BiText;
  prefillOrTtft: BiText;
  contextCeiling: BiText;
  memoryBehavior: BiText;
  qualityAnchor: BiText;
  verdict: BiText;
  command: string;
  commandNotes: BiText;
  harnessPairing: BiText;
}

export interface TrapWarning {
  id: string;
  severity: 'critical' | 'warning' | 'tip';
  title: BiText;
  body: BiText;
}

export interface UpgradeAdvice {
  headline: BiText;
  detail: BiText;
}

export interface CliSetupGuide {
  installTitle: BiText;
  installCmd: string;
  downloadTitle: BiText;
  downloadCmd: string;
  serveTitle: BiText;
  serveCmd: string;
  connectTitle: BiText;
  connectCmd: string;
}

export interface RecommendationResult {
  profileSummary: BiText;
  primary: StackOption;
  cliGuide: CliSetupGuide;
  alternatives: StackOption[];
  traps: TrapWarning[];
  upgradeRoi: UpgradeAdvice;
  agentStackTip: BiText;
}

export interface TierMatrixRow {
  id: string;
  platform: Platform;
  tierLabel: BiText;
  hardwareExamples: string;
  minRam: string;
  singleBestModel: string;
  singleEngine: string;
  singleSpeed: string;
  singleSpeedNum: number;
  singleContext: string;
  multiBestModel: string;
  multiEngine: string;
  multiSpeed: string;
  multiSpeedNum: number;
  multiContext: string;
  evidence: EvidenceTier;
  notes: BiText;
}

export interface ConcurrencyComparisonRow {
  model: string;
  topology: BiText;
  gpu: string;
  engine: string;
  c1Speed: number;
  c2Agg: number;
  c4Agg: number;
  c4PerStream: number;
  scalingFactor: string;
  contextC4: string;
  diskSpill: string;
}

export interface QualityLadderRow {
  model: string;
  pack: string;
  size: string;
  engine: string;
  humanEval: string;
  aime2024: string;
  multiHop: string;
  deepSweRef: string;
  verdict: BiText;
}

export interface AgentHarnessRow {
  name: string;
  repo: string;
  category: BiText;
  promptWeight: BiText;
  concurrencyPattern: BiText;
  recommendedSandbox: string;
  bestLocalFit: BiText;
}
