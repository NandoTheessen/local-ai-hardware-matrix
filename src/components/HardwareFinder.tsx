import { Check, Link2 } from 'lucide-react';
import { useState } from 'react';
import {
  AmdIntelTier,
  AppleRam,
  ConcurrencyMode,
  HardwareQuery,
  Lang,
  NvidiaArch,
  NvidiaVram,
  PcieGen,
  Platform,
  SystemRam,
  WorkloadGoal,
} from '../data/types';
import { UI_STRINGS } from '../i18n/translations';

interface HardwareFinderProps {
  lang: Lang;
  query: HardwareQuery;
  onChange: (next: HardwareQuery) => void;
  shareUrl: string;
}

const VRAM_OPTIONS: NvidiaVram[] = [8, 10, 12, 16, 24, 32, 96];
const RAM_OPTIONS: SystemRam[] = [16, 32, 64, 128];
const APPLE_OPTIONS: AppleRam[] = [32, 48, 64, 128, 256];

export function HardwareFinder({ lang, query, onChange, shareUrl }: HardwareFinderProps) {
  const t = UI_STRINGS[lang];
  const [copiedLink, setCopiedLink] = useState(false);

  const patch = (partial: Partial<HardwareQuery>) => onChange({ ...query, ...partial });

  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <aside className="panel" aria-label={t.secHardware}>
      <div className="panel-section">
        <p className="section-kicker">{t.secHardware}</p>

        {/* Platform */}
        <div className="field">
          <span className="field-label">{t.lblPlatform}</span>
          <div className="option-grid cols-1">
            {(
              [
                ['nvidia', t.platNvidia],
                ['apple', t.platApple],
                ['amd_intel', t.platAmdIntel],
              ] as [Platform, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`choice-btn ${query.platform === val ? 'active' : ''}`}
                onClick={() => patch({ platform: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* NVIDIA specific */}
        {query.platform === 'nvidia' && (
          <>
            <div className="field">
              <span className="field-label">{t.lblVram}</span>
              <div className="option-grid cols-4">
                {VRAM_OPTIONS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`choice-btn center ${query.vramGb === v ? 'active' : ''}`}
                    onClick={() => patch({ vramGb: v })}
                  >
                    {v === 96 ? '48-96G' : `${v} GB`}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">{t.lblSystemRam}</span>
              <div className="option-grid cols-4">
                {RAM_OPTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`choice-btn center ${query.systemRamGb === r ? 'active' : ''}`}
                    onClick={() => patch({ systemRamGb: r })}
                  >
                    {r === 128 ? '128G+' : `${r} GB`}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">{t.lblArch}</span>
              <div className="option-grid cols-1">
                {(
                  [
                    ['blackwell', t.archBlackwell],
                    ['ada', t.archAda],
                    ['ampere', t.archAmpere],
                  ] as [NvidiaArch, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`choice-btn ${query.nvidiaArch === val ? 'active' : ''}`}
                    onClick={() => patch({ nvidiaArch: val })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">{t.lblPcie}</span>
              <div className="option-grid cols-1">
                {(
                  [
                    ['gen4_5', t.pcieFast],
                    ['gen3', t.pcieGen3],
                  ] as [PcieGen, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`choice-btn ${query.pcieGen === val ? 'active' : ''}`}
                    onClick={() => patch({ pcieGen: val })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Apple Silicon specific */}
        {query.platform === 'apple' && (
          <div className="field">
            <span className="field-label">{t.lblAppleRam}</span>
            <div className="option-grid cols-3">
              {APPLE_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`choice-btn center ${query.appleRamGb === r ? 'active' : ''}`}
                  onClick={() => patch({ appleRamGb: r })}
                >
                  {r === 256 ? '256G+' : `${r} GB`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* AMD / Intel specific */}
        {query.platform === 'amd_intel' && (
          <div className="field">
            <span className="field-label">{t.lblAmdTier}</span>
            <div className="option-grid cols-1">
              {(
                [
                  ['discrete_12_16', t.amd12],
                  ['workstation_32', t.amd32],
                  ['unified_128', t.amd128],
                ] as [AmdIntelTier, string][]
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`choice-btn ${query.amdIntelTier === val ? 'active' : ''}`}
                  onClick={() => patch({ amdIntelTier: val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="panel-section">
        <p className="section-kicker">{t.secWorkload}</p>

        <div className="field">
          <span className="field-label">{t.lblConcurrency}</span>
          <div className="option-grid cols-1">
            {(
              [
                ['single', t.concSingle, t.concSingleDesc],
                ['single_agent', t.concSingleAgent, t.concSingleAgentDesc],
                ['multi_agent', t.concMulti, t.concMultiDesc],
              ] as [ConcurrencyMode, string, string][]
            ).map(([val, label, sub]) => (
              <button
                key={val}
                type="button"
                className={`choice-btn ${query.concurrency === val ? 'active' : ''}`}
                onClick={() => patch({ concurrency: val })}
              >
                <span>{label}</span>
                <span className="choice-sub">{sub}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">{t.lblGoal}</span>
          <div className="option-grid cols-1">
            {(
              [
                ['coding', t.goalCoding],
                ['personal_long_ctx', t.goalLongCtx],
                ['fast_subagents', t.goalFast],
                ['vision_gui', t.goalVision],
              ] as [WorkloadGoal, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`choice-btn ${query.goal === val ? 'active' : ''}`}
                onClick={() => patch({ goal: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn-secondary"
          style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}
          onClick={copyShare}
        >
          {copiedLink ? <Check size={14} /> : <Link2 size={14} />}
          <span>{copiedLink ? t.btnCopied : t.btnShare}</span>
        </button>
      </div>
    </aside>
  );
}
