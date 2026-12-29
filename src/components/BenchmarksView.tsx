import { QUALITY_LADDER_ROWS } from '../data/benchmarkData';
import { Lang } from '../data/types';
import { UI_STRINGS } from '../i18n/translations';

interface BenchmarksViewProps {
  lang: Lang;
}

export function BenchmarksView({ lang }: BenchmarksViewProps) {
  const t = UI_STRINGS[lang];

  return (
    <div>
      <p style={{ margin: '0 0 22px', color: 'var(--muted)', maxWidth: '80ch' }}>{t.benchIntro}</p>

      {/* Quality Ladder */}
      <h3 className="sub-heading">{t.benchQualityTitle}</h3>
      <div className="table-wrap" style={{ marginBottom: 28 }}>
        <table className="swiss-table">
          <thead>
            <tr>
              <th>{lang === 'de' ? 'Modell' : 'Model'}</th>
              <th>Pack & Engine</th>
              <th>{lang === 'de' ? 'Größe' : 'Size'}</th>
              <th>HumanEval</th>
              <th>AIME 2024</th>
              <th>Multi-Hop</th>
              <th>DeepSWE Ref</th>
              <th>{lang === 'de' ? 'Urteil' : 'Verdict'}</th>
            </tr>
          </thead>
          <tbody>
            {QUALITY_LADDER_ROWS.map((r) => (
              <tr key={`${r.model}-${r.pack}`}>
                <td>
                  <strong>{r.model}</strong>
                </td>
                <td className="mono" style={{ fontSize: 12 }}>
                  {r.pack}
                  <div style={{ color: 'var(--muted)' }}>{r.engine}</div>
                </td>
                <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                  {r.size}
                </td>
                <td className="mono" style={{ fontWeight: 600 }}>
                  {r.humanEval}
                </td>
                <td className="mono">{r.aime2024}</td>
                <td className="mono">{r.multiHop}</td>
                <td className="mono">{r.deepSweRef}</td>
                <td style={{ color: 'var(--muted)', maxWidth: 260 }}>{r.verdict[lang]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Controlled Ablations Highlight */}
      <div className="insight-grid">
        <article className="insight-card accent">
          <h3>
            {lang === 'de'
              ? '8 GB GPU: Sparse-MoE schlägt 30B-Dense um Faktor 15 bis 20 (RTX 3070 Ti)'
              : '8 GB GPU: Sparse MoE Beats Dense 30B by 15x to 20x (RTX 3070 Ti)'}
          </h3>
          <p>
            {lang === 'de'
              ? 'Gemessen auf einer 8-GB-RTX-3070-Ti: Muse Glimmer 1.5 (Dense 30B) lagert 11 FFN-Layer auf die CPU aus und fällt auf 2,2 bis 4,0 tok/s ab. Mistral 5 Nano (Strata IQ2_S) erreicht 66,8 bis 68,0 tok/s (IQ3_S: 256K Kontext, 10/10 HE) und selbst bei 16 GB RAM + kalter NVMe noch 32,2 tok/s.'
              : 'Measured on a physical 8 GB RTX 3070 Ti: dense 30B Muse Glimmer 1.5 spills 11 FFN layers to CPU and drops to 2.2 to 4.0 tok/s. Mistral 5 Nano (Strata IQ2_S) hits 66.8 to 68.0 tok/s (IQ3_S: 256K context, 10/10 HE) and holds 32.2 tok/s even on 16 GB RAM + cold NVMe.'}
          </p>
        </article>
        <article className="insight-card accent">
          <h3>
            {lang === 'de'
              ? '12 GB & 16 GB Blackwell Sprung: 316 tok/s Qwen 4 & 407 tok/s Glimmer'
              : '12 GB & 16 GB Blackwell Jump: 316 tok/s Qwen 4 & 407 tok/s Glimmer'}
          </h3>
          <p>
            {lang === 'de'
              ? 'Auf einer 12-GB-RTX-5070 (32 GB RAM) schafft Qwen 4 Basalt STQ-4.0b 316,0 tok/s im C=4 (100/Stream, 12/12 Fakten). Auf einer 16-GB-RTX-5080 erreicht Muse Glimmer Basalt STQ-3.00 406,7 tok/s Code (137,3 @ 482K, 512K) und Mistral 5 NInfer 1M verlustfrei bei 104 bis 69 tok/s (4/4 @ 965K).'
              : 'On a physical 12 GB RTX 5070 (32 GB RAM), Qwen 4 Basalt STQ-4.0b hits 316.0 tok/s at C=4 (100/stream, 12/12 needles). On a physical 16 GB RTX 5080, Muse Glimmer Basalt STQ-3.00 hits 406.7 tok/s code (137.3 @ 482K, 512K) and Mistral 5 NInfer runs 1M lossless at 104 to 69 tok/s (4/4 @ 965K).'}
          </p>
        </article>
        <article className="insight-card">
          <h3>
            {lang === 'de'
              ? '32 GB vs. 64 GB RAM (Mistral 5 Nano auf 12-GB- & 16-GB-GPUs)'
              : '32 GB vs. 64 GB RAM (Mistral 5 Nano on Physical 12 GB & 16 GB GPUs)'}
          </h3>
          <p>
            {lang === 'de'
              ? 'Mit 32 GB RAM lagert Mistral 5 Nano im C=4-Betrieb auf die SSD aus (95,3 tok/s gesamt auf RTX 4070 Ti). Mit 64 GB RAM verschwindet der SSD-Spill komplett: Auf einer 12-GB-RTX-3060 läuft verlustfreies MXFP4 (256K) mit 43,4 bis 35,2 tok/s; auf einer 16-GB-RTX-5080 schafft STQ-2.5bit 230,5 tok/s im C=4 bei 0,0 MB/s Disk.'
              : 'On physical 32 GB RAM, Mistral 5 Nano spills to NVMe at C=4 (95.3 tok/s agg on RTX 4070 Ti). With 64 GB RAM, disk spill hits 0.0 MB/s: a 12 GB RTX 3060 runs lossless MXFP4 (256K) at 43.4 to 35.2 tok/s, and a 16 GB RTX 5080 hits 230.5 tok/s at C=4.'}
          </p>
        </article>
        <article className="insight-card">
          <h3>
            {lang === 'de'
              ? 'PCIe Gen3 vs. Gen5 (Zwei 12-GB-RTX-5070 im Direktvergleich)'
              : 'PCIe Gen3 vs. Gen5 (Two Real Physical 12 GB RTX 5070 Hosts)'}
          </h3>
          <p>
            {lang === 'de'
              ? 'Identische 31 GiB RAM: PCIe Gen5 x16 + 40,5 GB/s RAM erreichte 75,7 tok/s (STQ-2.5bit C=2) vs. 51,8 tok/s auf PCIe Gen3 x16 + 19,8 GB/s RAM (1,46x bis 1,78x langsamer), obwohl der Gen3-Host eine 34 % schnellere NVMe hatte.'
              : 'Identical physical 31 GiB RAM: PCIe Gen5 x16 + 40.5 GB/s RAM hit 75.7 tok/s (STQ-2.5bit C=2) vs. 51.8 tok/s on PCIe Gen3 x16 + 19.8 GB/s RAM (1.46x to 1.78x slower), even though the Gen3 host had a 34% faster NVMe.'}
          </p>
        </article>
      </div>

      {/* Methodology */}
      <section className="panel">
        <p className="section-kicker">{t.benchMethTitle}</p>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <li>{t.benchMeth1}</li>
          <li>{t.benchMeth2}</li>
          <li>{t.benchMeth3}</li>
          <li>
            {lang === 'de'
              ? 'Alle rohen JSONL-Messdaten, Hardware-Profile und interaktiven HTML-Dashboards liegen offen im Companion-Repo:'
              : 'All raw JSONL logs, hardware fingerprints, and interactive HTML dashboards are published openly in the companion repo:'}{' '}
            <a
              href="https://github.com/NandoTheessen/local-ai-benchmarks"
              target="_blank"
              rel="noreferrer"
              className="engine-link"
            >
              NandoTheessen/local-ai-benchmarks ↗
            </a>
          </li>
          <li>
            {t.benchMeth4}{' '}
            <a
              href="https://github.com/NandoTheessen/local-ai-hardware-matrix/blob/main/CONTRIBUTING.md"
              target="_blank"
              rel="noreferrer"
              className="engine-link"
            >
              CONTRIBUTING.md ↗
            </a>
          </li>
        </ul>
      </section>
    </div>
  );
}
