import { useState } from 'react';
import { TIER_MATRIX_ROWS } from '../data/benchmarkData';
import { Lang, Platform } from '../data/types';
import { UI_STRINGS } from '../i18n/translations';

interface TierMatrixTableProps {
  lang: Lang;
  onSelectPresetRow: (rowId: string) => void;
}

export function TierMatrixTable({ lang, onSelectPresetRow }: TierMatrixTableProps) {
  const t = UI_STRINGS[lang];
  const [platformFilter, setPlatformFilter] = useState<'all' | Platform>('all');
  const [mode, setMode] = useState<'single' | 'multi'>('single');

  const rows = TIER_MATRIX_ROWS.filter(
    (r) => platformFilter === 'all' || r.platform === platformFilter
  );

  return (
    <div>
      <p style={{ margin: '0 0 18px', color: 'var(--muted)', maxWidth: '78ch' }}>{t.matrixIntro}</p>

      <div className="table-toolbar">
        <div className="segmented" role="group" aria-label="Platform filter">
          {(
            [
              ['all', t.matrixFilterAll],
              ['nvidia', t.platNvidia],
              ['apple', t.platApple],
              ['amd_intel', t.platAmdIntel],
            ] as ['all' | Platform, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={platformFilter === val ? 'active' : ''}
              onClick={() => setPlatformFilter(val)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="segmented" role="group" aria-label="Concurrency mode">
          <button
            type="button"
            className={mode === 'single' ? 'active' : ''}
            onClick={() => setMode('single')}
          >
            {t.matrixModeSingle}
          </button>
          <button
            type="button"
            className={mode === 'multi' ? 'active' : ''}
            onClick={() => setMode('multi')}
          >
            {t.matrixModeMulti}
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="swiss-table">
          <thead>
            <tr>
              <th>{t.colTier}</th>
              <th>{t.colModel}</th>
              <th>{t.colEngine}</th>
              <th>{t.colSpeed}</th>
              <th>{t.colContext}</th>
              <th>{t.colNotes}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const speedNum = mode === 'single' ? row.singleSpeedNum : row.multiSpeedNum;
              const pct = Math.min(100, Math.max(8, Math.round((speedNum / 500) * 100)));
              return (
                <tr key={row.id}>
                  <td>
                    <button
                      type="button"
                      onClick={() => onSelectPresetRow(row.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: 'inherit',
                        font: 'inherit',
                      }}
                    >
                      <strong style={{ display: 'block', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                        {row.tierLabel[lang]}
                      </strong>
                      <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {row.hardwareExamples}
                      </span>
                    </button>
                  </td>
                  <td>
                    <strong>{mode === 'single' ? row.singleBestModel : row.multiBestModel}</strong>
                    <div style={{ marginTop: 4 }}>
                      <span className={`evidence-badge ${row.evidence}`} style={{ padding: '2px 6px', fontSize: 10 }}>
                        {row.evidence === 'measured'
                          ? t.badgeMeasured
                          : row.evidence === 'verified_ref'
                            ? t.badgeVerifiedRef
                            : t.badgeArchFit}
                      </span>
                    </div>
                  </td>
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {mode === 'single' ? row.singleEngine : row.multiEngine}
                  </td>
                  <td className="mono" style={{ minWidth: 145 }}>
                    <strong>{mode === 'single' ? row.singleSpeed : row.multiSpeed}</strong>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                  <td className="mono">{mode === 'single' ? row.singleContext : row.multiContext}</td>
                  <td style={{ color: 'var(--muted)', maxWidth: 270 }}>{row.notes[lang]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
