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
              ? '32 GB vs. 64 GB RAM (Mistral 5 Nano auf physischen 12-GB- & 16-GB-GPUs)'
              : '32 GB vs. 64 GB RAM (Mistral 5 Nano on Physical 12 GB & 16 GB GPUs)'}
          </h3>
          <p>
            {lang === 'de'
              ? 'Mit 32 GB RAM lagert Mistral 5 Nano im C=4-Betrieb auf die SSD aus (95,3 tok/s gesamt auf RTX 4070 Ti). Mit 64 GB RAM verschwindet der SSD-Spill komplett: Auf echter 16-GB-RTX-5080 erreichte STQ-2.5bit 230,5 tok/s gesamt (58,7/s) und verlustfreies MXFP4 113,4 tok/s bei 0,0 MB/s Disk.'
              : 'On physical 32 GB RAM, Mistral 5 Nano spills to NVMe at C=4 (95.3 tok/s agg on RTX 4070 Ti). With 64 GB RAM, disk spill drops to 0.0 MB/s: on physical 16 GB RTX 5080, STQ-2.5bit hit 230.5 tok/s agg (58.7/s) and lossless MXFP4 hit 113.4 tok/s.'}
          </p>
        </article>
        <article className="insight-card">
          <h3>
            {lang === 'de'
              ? 'PCIe Gen3 vs. Gen5 (Zwei echte 12-GB-RTX-5070 im Vergleich)'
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
