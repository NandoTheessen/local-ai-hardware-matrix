import { BarChart3, Cpu, Layers, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BenchmarksView } from './components/BenchmarksView';
import { ConcurrencyView } from './components/ConcurrencyView';
import { HardwareFinder } from './components/HardwareFinder';
import { Header } from './components/Header';
import { NewsletterFooter } from './components/NewsletterFooter';
import { RecommendationView } from './components/RecommendationView';
import { TierMatrixTable } from './components/TierMatrixTable';
import { resolveRecommendation } from './data/recommendations';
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
} from './data/types';
import { UI_STRINGS } from './i18n/translations';

type TabKey = 'finder' | 'matrix' | 'concurrency' | 'benchmarks';

const DEFAULT_QUERY: HardwareQuery = {
  platform: 'nvidia',
  nvidiaArch: 'blackwell',
  vramGb: 12,
  systemRamGb: 32,
  pcieGen: 'gen4_5',
  appleRamGb: 32,
  amdIntelTier: 'workstation_32',
  concurrency: 'multi_agent',
  goal: 'coding',
};

function parseInitialState(): { lang: Lang; tab: TabKey; query: HardwareQuery } {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  const browserDe = navigator.language?.toLowerCase().startsWith('de');
  const lang: Lang = urlLang === 'de' ? 'de' : urlLang === 'en' ? 'en' : browserDe ? 'de' : 'en';

  const tabParam = params.get('tab');
  const tab: TabKey =
    tabParam === 'matrix' || tabParam === 'concurrency' || tabParam === 'benchmarks'
      ? tabParam
      : 'finder';

  const q: HardwareQuery = { ...DEFAULT_QUERY };
  const plat = params.get('platform');
  if (plat === 'nvidia' || plat === 'apple' || plat === 'amd_intel') q.platform = plat as Platform;
  const arch = params.get('arch');
  if (arch === 'blackwell' || arch === 'ada' || arch === 'ampere') q.nvidiaArch = arch as NvidiaArch;
  const vram = Number(params.get('vram'));
  if ([8, 10, 12, 16, 24, 32, 96].includes(vram)) q.vramGb = vram as NvidiaVram;
  const ram = Number(params.get('ram'));
  if ([16, 32, 64, 128].includes(ram)) q.systemRamGb = ram as SystemRam;
  const pcie = params.get('pcie');
  if (pcie === 'gen4_5' || pcie === 'gen3') q.pcieGen = pcie as PcieGen;
  const mac = Number(params.get('mac'));
  if ([32, 48, 64, 128, 256].includes(mac)) q.appleRamGb = mac as AppleRam;
  const amd = params.get('amd');
  if (amd === 'discrete_12_16' || amd === 'workstation_32' || amd === 'unified_128') {
    q.amdIntelTier = amd as AmdIntelTier;
  }
  const mode = params.get('mode');
  if (mode === 'single' || mode === 'single_agent' || mode === 'multi_agent') {
    q.concurrency = mode as ConcurrencyMode;
  }
  const goal = params.get('goal');
  if (
    goal === 'coding' ||
    goal === 'personal_long_ctx' ||
    goal === 'fast_subagents' ||
    goal === 'vision_gui'
  ) {
    q.goal = goal as WorkloadGoal;
  }

  return { lang, tab, query: q };
}

export function App() {
  const initial = useMemo(() => parseInitialState(), []);
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [tab, setTab] = useState<TabKey>(initial.tab);
  const [query, setQuery] = useState<HardwareQuery>(initial.query);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const t = UI_STRINGS[lang];
  const result = useMemo(() => resolveRecommendation(query), [query]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('lang', lang);
    if (tab !== 'finder') params.set('tab', tab);
    params.set('platform', query.platform);
    if (query.platform === 'nvidia') {
      params.set('vram', String(query.vramGb));
      params.set('ram', String(query.systemRamGb));
      params.set('arch', query.nvidiaArch);
      if (query.pcieGen === 'gen3') params.set('pcie', 'gen3');
    } else if (query.platform === 'apple') {
      params.set('mac', String(query.appleRamGb));
    } else {
      params.set('amd', query.amdIntelTier);
    }
    params.set('mode', query.concurrency);
    params.set('goal', query.goal);
    return `?${params.toString()}`;
  }, [lang, tab, query]);

  useEffect(() => {
    window.history.replaceState(null, '', queryString);
  }, [queryString]);

  const shareUrl = `${window.location.origin}${window.location.pathname}${queryString}`;

  const applyPreset = (patch: Partial<HardwareQuery>) => {
    setQuery((prev) => ({ ...prev, ...patch }));
    setTab('finder');
  };

  const handleSelectMatrixRow = (rowId: string) => {
    const map: Record<string, Partial<HardwareQuery>> = {
      'nv-8gb-16ram': { platform: 'nvidia', vramGb: 8, systemRamGb: 16, nvidiaArch: 'ampere', concurrency: 'single' },
      'nv-8gb-32ram': { platform: 'nvidia', vramGb: 8, systemRamGb: 32, nvidiaArch: 'ampere', concurrency: 'single', goal: 'personal_long_ctx' },
      'nv-10gb': { platform: 'nvidia', vramGb: 10, systemRamGb: 32, nvidiaArch: 'ampere', concurrency: 'single', goal: 'coding' },
      'nv-12gb-32ram': { platform: 'nvidia', vramGb: 12, systemRamGb: 32, nvidiaArch: 'ada', concurrency: 'multi_agent', goal: 'coding' },
      'nv-12gb-64ram': { platform: 'nvidia', vramGb: 12, systemRamGb: 64, nvidiaArch: 'blackwell', concurrency: 'multi_agent', goal: 'personal_long_ctx' },
      'nv-16gb-bw': { platform: 'nvidia', vramGb: 16, systemRamGb: 32, nvidiaArch: 'blackwell', concurrency: 'multi_agent', goal: 'coding' },
      'nv-24gb': { platform: 'nvidia', vramGb: 24, systemRamGb: 64, nvidiaArch: 'ada', concurrency: 'single', goal: 'personal_long_ctx' },
      'nv-32gb-bw': { platform: 'nvidia', vramGb: 32, systemRamGb: 64, nvidiaArch: 'blackwell', concurrency: 'single', goal: 'coding' },
      'nv-96gb': { platform: 'nvidia', vramGb: 96, systemRamGb: 128, nvidiaArch: 'blackwell', concurrency: 'multi_agent', goal: 'coding' },
      'mac-32gb': { platform: 'apple', appleRamGb: 32, concurrency: 'single', goal: 'coding' },
      'mac-48gb': { platform: 'apple', appleRamGb: 48, concurrency: 'single', goal: 'coding' },
      'mac-64gb': { platform: 'apple', appleRamGb: 64, concurrency: 'single', goal: 'personal_long_ctx' },
      'mac-128gb': { platform: 'apple', appleRamGb: 128, concurrency: 'single', goal: 'coding' },
      'amd-workstation': { platform: 'amd_intel', amdIntelTier: 'workstation_32', concurrency: 'single', goal: 'coding' },
    };
    if (map[rowId]) applyPreset(map[rowId]);
  };

  return (
    <div id="top">
      <Header
        lang={lang}
        onLangChange={setLang}
        theme={theme}
        onThemeToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
      />

      {/* Editorial Swiss Hero */}
      <section className="hero">
        <div className="container">
          <p className="kicker">{t.kicker}</p>
          <h1>{t.heroTitle}</h1>
          <p className="hero-sub">{t.heroSubtitle}</p>
          <div className="hero-badges">
            <span className="meta-pill">{t.heroBadgeRuns}</span>
            <span className="meta-pill">{t.heroBadgeTiers}</span>
            <span className="meta-pill">{t.heroBadgeFree}</span>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <nav className="nav-tabs" aria-label="Views">
        <div className="container" style={{ display: 'flex' }}>
          <button
            type="button"
            className={tab === 'finder' ? 'active' : ''}
            onClick={() => setTab('finder')}
          >
            <SlidersHorizontal size={14} />
            <span>{t.tabFinder}</span>
          </button>
          <button
            type="button"
            className={tab === 'matrix' ? 'active' : ''}
            onClick={() => setTab('matrix')}
          >
            <Layers size={14} />
            <span>{t.tabMatrix}</span>
          </button>
          <button
            type="button"
            className={tab === 'concurrency' ? 'active' : ''}
            onClick={() => setTab('concurrency')}
          >
            <Cpu size={14} />
            <span>{t.tabConcurrency}</span>
          </button>
          <button
            type="button"
            className={tab === 'benchmarks' ? 'active' : ''}
            onClick={() => setTab('benchmarks')}
          >
            <BarChart3 size={14} />
            <span>{t.tabBenchmarks}</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <div className="container">
          {tab === 'finder' && (
            <>
              <div className="presets-bar">
                <span className="presets-label">{t.presetsLabel}</span>
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() =>
                    applyPreset({
                      platform: 'nvidia',
                      vramGb: 8,
                      systemRamGb: 16,
                      nvidiaArch: 'ampere',
                      pcieGen: 'gen4_5',
                      concurrency: 'single',
                      goal: 'coding',
                    })
                  }
                >
                  {t.preset8gb}
                </button>
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() =>
                    applyPreset({
                      platform: 'nvidia',
                      vramGb: 12,
                      systemRamGb: 32,
                      nvidiaArch: 'ada',
                      pcieGen: 'gen4_5',
                      concurrency: 'multi_agent',
                      goal: 'coding',
                    })
                  }
                >
                  {t.preset12gb}
                </button>
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() =>
                    applyPreset({
                      platform: 'nvidia',
                      vramGb: 16,
                      systemRamGb: 32,
                      nvidiaArch: 'blackwell',
                      pcieGen: 'gen4_5',
                      concurrency: 'multi_agent',
                      goal: 'coding',
                    })
                  }
                >
                  {t.preset16gb}
                </button>
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() =>
                    applyPreset({
                      platform: 'apple',
                      appleRamGb: 32,
                      concurrency: 'single',
                      goal: 'coding',
                    })
                  }
                >
                  {t.presetMac32}
                </button>
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() =>
                    applyPreset({
                      platform: 'apple',
                      appleRamGb: 48,
                      concurrency: 'single',
                      goal: 'coding',
                    })
                  }
                >
                  {t.presetMac48}
                </button>
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() =>
                    applyPreset({
                      platform: 'nvidia',
                      vramGb: 24,
                      systemRamGb: 64,
                      nvidiaArch: 'ada',
                      pcieGen: 'gen4_5',
                      concurrency: 'single',
                      goal: 'personal_long_ctx',
                    })
                  }
                >
                  {t.preset24gb}
                </button>
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() =>
                    applyPreset({
                      platform: 'nvidia',
                      vramGb: 32,
                      systemRamGb: 64,
                      nvidiaArch: 'blackwell',
                      pcieGen: 'gen4_5',
                      concurrency: 'single',
                      goal: 'coding',
                    })
                  }
                >
                  {t.preset32gb}
                </button>
              </div>

              <div className="finder-grid">
                <HardwareFinder
                  lang={lang}
                  query={query}
                  onChange={setQuery}
                  shareUrl={shareUrl}
                />
                <RecommendationView lang={lang} result={result} />
              </div>
            </>
          )}

          {tab === 'matrix' && (
            <TierMatrixTable lang={lang} onSelectPresetRow={handleSelectMatrixRow} />
          )}

          {tab === 'concurrency' && <ConcurrencyView lang={lang} />}

          {tab === 'benchmarks' && <BenchmarksView lang={lang} />}
        </div>
      </main>

      <NewsletterFooter lang={lang} />
    </div>
  );
}
