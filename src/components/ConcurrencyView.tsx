import {
  AGENT_HARNESS_ROWS,
  CONCURRENCY_SCALING_ROWS,
  EMBER_TRAP_COMPARISON,
} from '../data/benchmarkData';
import { Lang } from '../data/types';
import { UI_STRINGS } from '../i18n/translations';

interface ConcurrencyViewProps {
  lang: Lang;
}

export function ConcurrencyView({ lang }: ConcurrencyViewProps) {
  const t = UI_STRINGS[lang];

  return (
    <div>
      <p style={{ margin: '0 0 22px', color: 'var(--muted)', maxWidth: '78ch' }}>{t.concIntro}</p>

      {/* 4 Systems Laws */}
      <div className="insight-grid">
        <article className="insight-card accent">
          <h3>{t.concCard1Title}</h3>
          <p>{t.concCard1Body}</p>
        </article>
        <article className="insight-card accent">
          <h3>{t.concCard2Title}</h3>
          <p>{t.concCard2Body}</p>
        </article>
        <article className="insight-card">
          <h3>{t.concCard3Title}</h3>
          <p>{t.concCard3Body}</p>
        </article>
        <article className="insight-card">
          <h3>{t.concCard4Title}</h3>
          <p>{t.concCard4Body}</p>
        </article>
      </div>

      {/* Ember KV Eviction Visual Chart */}
      <section className="chart-card">
        <p className="section-kicker">
          {lang === 'de'
            ? 'GEMESSENE SINGLE-SLOT-FALLE · 16 GB BLACKWELL (TURN-2 WARM WALL-TIME)'
            : 'MEASURED SINGLE-SLOT TRAP · 16 GB BLACKWELL (TURN-2 WARM WALL TIME)'}
        </p>
        <h3 style={{ margin: '0 0 14px', fontSize: 19 }}>
          {lang === 'de'
            ? 'Warum C=1-Benchmarks bei parallelen Agenten täuschen (48,8 s vs. 4,3 s)'
            : 'Why C=1 benchmarks mislead on parallel agents (48.8s vs. 4.3s)'}
        </h3>
        {EMBER_TRAP_COMPARISON.map((row) => {
          const widthPct = Math.max(4, Math.round((row.wallSec / 50) * 100));
          return (
            <div key={row.label.en} className="chart-row">
              <div>
                <strong style={{ fontSize: 13.5 }}>{row.label[lang]}</strong>
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  TTFT: {row.ttftSec}s · {row.aggTokS} tok/s
                </div>
              </div>
              <div>
                <div className="bar-track" style={{ height: 14, marginTop: 0 }}>
                  <div
                    className={`bar-fill ${row.status === 'bad' ? 'bad' : 'good'}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong className="mono">{row.wallSec}s</strong>
                <span className={`status-tag ${row.status}`}>{row.cacheSpeedup}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Dense vs MoE Scaling Table */}
      <h3 className="sub-heading" style={{ marginTop: 28 }}>
        {lang === 'de'
          ? 'Gemessene Skalierung von C=1 auf C=2 und C=4 (12 GB & 16 GB GPUs)'
          : 'Measured Scaling from C=1 to C=2 and C=4 (Real 12 GB & 16 GB GPUs)'}
      </h3>
      <div className="table-wrap" style={{ marginBottom: 28 }}>
        <table className="swiss-table">
          <thead>
            <tr>
              <th>{lang === 'de' ? 'Modell & Topologie' : 'Model & Topology'}</th>
              <th>GPU / Engine</th>
              <th>C=1</th>
              <th>C=2 Agg</th>
              <th>C=4 Agg (Per Stream)</th>
              <th>{lang === 'de' ? 'Faktor' : 'Scale'}</th>
              <th>{lang === 'de' ? 'Kontext / Disk' : 'Context / Disk'}</th>
            </tr>
          </thead>
          <tbody>
            {CONCURRENCY_SCALING_ROWS.map((r) => (
              <tr key={`${r.model}-${r.gpu}`}>
                <td>
                  <strong>{r.model}</strong>
                  <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {r.topology[lang]}
                  </div>
                </td>
                <td className="mono">
                  {r.gpu}
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{r.engine}</div>
                </td>
                <td className="mono">{r.c1Speed} tok/s</td>
                <td className="mono">{r.c2Agg} tok/s</td>
                <td className="mono">
                  <strong style={{ color: 'var(--vermilion)' }}>{r.c4Agg} tok/s</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>({r.c4PerStream}/s)</div>
                </td>
                <td className="mono">
                  <strong>{r.scalingFactor}</strong>
                </td>
                <td className="mono">
                  {r.contextC4}
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{r.diskSpill}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Agent Harness & Sandbox Pairing Matrix */}
      <h3 className="sub-heading">
        {lang === 'de'
          ? 'Agent-Harness & Sandbox-Matrix (HarnessTax & Isolation)'
          : 'Agent Harness & Sandbox Matrix (HarnessTax & Isolation)'}
      </h3>
      <div className="table-wrap">
        <table className="swiss-table">
          <thead>
            <tr>
              <th>Harness</th>
              <th>{lang === 'de' ? 'Kategorie' : 'Category'}</th>
              <th>{lang === 'de' ? 'Prompt-Gewicht' : 'Prompt Weight'}</th>
              <th>{lang === 'de' ? 'Parallelität' : 'Concurrency'}</th>
              <th>Sandbox</th>
              <th>{lang === 'de' ? 'Lokal-Urteil' : 'Local Hardware Fit'}</th>
            </tr>
          </thead>
          <tbody>
            {AGENT_HARNESS_ROWS.map((h) => (
              <tr key={h.name}>
                <td>
                  <a href={h.repo} target="_blank" rel="noreferrer" className="engine-link">
                    {h.name} ↗
                  </a>
                </td>
                <td>{h.category[lang]}</td>
                <td className="mono" style={{ fontSize: 12 }}>
                  {h.promptWeight[lang]}
                </td>
                <td className="mono" style={{ fontSize: 12 }}>
                  {h.concurrencyPattern[lang]}
                </td>
                <td className="mono" style={{ fontSize: 12 }}>
                  {h.recommendedSandbox}
                </td>
                <td style={{ color: 'var(--muted)' }}>{h.bestLocalFit[lang]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
