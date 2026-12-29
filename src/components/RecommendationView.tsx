import { AlertTriangle, ArrowUpRight, Check, Copy, Cpu, ShieldAlert, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { EvidenceTier, Lang, RecommendationResult } from '../data/types';
import { NEWSLETTER, UI_STRINGS } from '../i18n/translations';

interface RecommendationViewProps {
  lang: Lang;
  result: RecommendationResult;
}

function evidenceLabel(tier: EvidenceTier, t: Record<string, string>) {
  if (tier === 'measured') return t.badgeMeasured;
  if (tier === 'verified_ref') return t.badgeVerifiedRef;
  return t.badgeArchFit;
}

export function RecommendationView({ lang, result }: RecommendationViewProps) {
  const t = UI_STRINGS[lang];
  const nl = NEWSLETTER[lang];
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { primary } = result;

  const copyCommand = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div className="result-stack">
      {/* Winner Blueprint Card */}
      <section className="winner-card">
        <div className="winner-top">
          <div>
            <p className="profile-chip">{result.profileSummary[lang]}</p>
            <p className="winner-role">{primary.roleLabel[lang]}</p>
            <h2 className="winner-title">{primary.modelName}</h2>
            <p className="winner-subtitle">
              <span>{primary.quantPack}</span>
              <span>·</span>
              <a
                href={primary.engine.url}
                target="_blank"
                rel="noreferrer"
                className="engine-link"
              >
                {primary.engine.name} ↗
              </a>
              <span>·</span>
              <span>{primary.modelLicense}</span>
            </p>
          </div>
          <span className={`evidence-badge ${primary.evidence}`}>
            <Cpu size={13} />
            {evidenceLabel(primary.evidence, t)}
          </span>
        </div>

        {/* Monospace Swiss Metrics Grid */}
        <div className="metrics-grid">
          <div className="metric-cell">
            <div className="metric-label">{t.lblDecode}</div>
            <div className="metric-value highlight">{primary.decodeSpeed[lang]}</div>
          </div>
          {primary.perStreamSpeed ? (
            <div className="metric-cell">
              <div className="metric-label">{t.lblPerStream}</div>
              <div className="metric-value highlight">{primary.perStreamSpeed[lang]}</div>
            </div>
          ) : (
            <div className="metric-cell">
              <div className="metric-label">{lang === 'de' ? 'Slot-Modus' : 'Slot Mode'}</div>
              <div className="metric-value">
                {primary.engine.multiSlotSafe
                  ? lang === 'de'
                    ? 'Multi-Slot-fähig (C=1 bis 4)'
                    : 'Multi-slot safe (C=1 to 4)'
                  : lang === 'de'
                    ? 'Nur Single-Slot (C=1)'
                    : 'Single-slot only (C=1)'}
              </div>
            </div>
          )}
          <div className="metric-cell">
            <div className="metric-label">{t.lblPrefill}</div>
            <div className="metric-value">{primary.prefillOrTtft[lang]}</div>
          </div>
          <div className="metric-cell">
            <div className="metric-label">{t.lblContext}</div>
            <div className="metric-value">{primary.contextCeiling[lang]}</div>
          </div>
          <div className="metric-cell">
            <div className="metric-label">{t.lblMemory}</div>
            <div className="metric-value">{primary.memoryBehavior[lang]}</div>
          </div>
          <div className="metric-cell">
            <div className="metric-label">{t.lblQuality}</div>
            <div className="metric-value">{primary.qualityAnchor[lang]}</div>
          </div>
        </div>

        {/* Verdict */}
        <div className="verdict-box">
          <h3>{t.lblWhyWins}</h3>
          <p>{primary.verdict[lang]}</p>
        </div>

        {/* Agent Harness Strip */}
        <div className="harness-strip">
          <strong>{t.lblAgentHarness}</strong>
          <div>{primary.harnessPairing[lang]}</div>
          <div style={{ marginTop: 6, fontSize: 13, opacity: 0.85 }}>{result.agentStackTip[lang]}</div>
        </div>

        {/* Copy-Paste Launch Command */}
        <div className="cmd-box">
          <div className="cmd-header">
            <span className="cmd-header-title">{t.lblLaunchCmd}</span>
            <button
              type="button"
              className="cmd-copy-btn"
              onClick={() => copyCommand(primary.id, primary.command)}
            >
              {copiedId === primary.id ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedId === primary.id ? t.btnCopiedCmd : t.btnCopyCmd}</span>
            </button>
          </div>
          <pre>
            <code>{primary.command}</code>
          </pre>
          <div className="cmd-note">{primary.commandNotes[lang]}</div>
        </div>

        <p className="evidence-footnote">{primary.evidenceNote[lang]}</p>
      </section>

      {/* Traps & Warnings */}
      {result.traps.length > 0 && (
        <section>
          <h3 className="sub-heading" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={14} />
            {t.lblTrapsTitle}
          </h3>
          <div className="trap-list">
            {result.traps.map((trap) => (
              <div key={trap.id} className={`trap-item ${trap.severity}`}>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <AlertTriangle size={14} />
                  {trap.title[lang]}
                </h4>
                <p>{trap.body[lang]}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upgrade ROI Advisor */}
      <section className="upgrade-card">
        <p className="sub-heading" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <TrendingUp size={14} />
          {t.lblUpgradeTitle}
        </p>
        <h3>{result.upgradeRoi.headline[lang]}</h3>
        <p>{result.upgradeRoi.detail[lang]}</p>
      </section>

      {/* Strong Alternatives */}
      {result.alternatives.length > 0 && (
        <section>
          <h3 className="sub-heading">{t.lblAlternatives}</h3>
          <div className="alt-grid">
            {result.alternatives.map((alt) => (
              <article key={alt.id} className="alt-card">
                <span className={`evidence-badge ${alt.evidence}`} style={{ alignSelf: 'flex-start' }}>
                  {evidenceLabel(alt.evidence, t)}
                </span>
                <h4>{alt.modelName}</h4>
                <div className="alt-meta">
                  {alt.engine.name} · {alt.decodeSpeed[lang]}
                </div>
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  {alt.quantPack} · {alt.contextCeiling[lang]}
                </div>
                <p className="alt-desc">{alt.verdict[lang]}</p>
                <pre className="alt-cmd">
                  <code>{alt.command}</code>
                </pre>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => copyCommand(alt.id, alt.command)}
                >
                  {copiedId === alt.id ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copiedId === alt.id ? t.btnCopiedCmd : t.btnCopyCmd}</span>
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Inline Editorial Newsletter CTA */}
      <section className="inline-cta">
        <div>
          <p className="kicker">{t.ctaInlineKicker}</p>
          <h3>{t.ctaInlineTitle}</h3>
          <p>{t.ctaInlineBody}</p>
        </div>
        <div className="cta-actions">
          <a
            href={nl.subscribeUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-primary"
          >
            <span>{nl.ctaButton}</span>
            <ArrowUpRight size={15} />
          </a>
          <a
            href={nl.otherUrl}
            target="_blank"
            rel="noreferrer"
            className="cta-secondary-link"
          >
            {nl.otherLabel} ↗
          </a>
        </div>
      </section>
    </div>
  );
}
