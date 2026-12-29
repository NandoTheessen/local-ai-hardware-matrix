import { Moon, Sun, ArrowUpRight, Github } from 'lucide-react';
import { Lang } from '../data/types';
import { NEWSLETTER } from '../i18n/translations';

interface HeaderProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
}

export function Header({ lang, onLangChange, theme, onThemeToggle }: HeaderProps) {
  const nl = NEWSLETTER[lang];
  const lockupSrc =
    lang === 'de'
      ? theme === 'dark'
        ? './brand/lockup-ki-dark.svg'
        : './brand/lockup-ki-light.svg'
      : theme === 'dark'
        ? './brand/lockup-ai-dark.svg'
        : './brand/lockup-ai-light.svg';

  return (
    <>
      <div className="monolith-top-cap" />
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-lockup" aria-label={nl.name}>
            <img src={lockupSrc} alt={nl.name} />
          </a>

          <div className="header-controls">
            <div className="segmented" role="group" aria-label="Language">
              <button
                type="button"
                className={lang === 'en' ? 'active' : ''}
                onClick={() => onLangChange('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={lang === 'de' ? 'active' : ''}
                onClick={() => onLangChange('de')}
              >
                DE
              </button>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={onThemeToggle}
              aria-label="Toggle color theme"
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            <a
              href="https://github.com/NandoTheessen/local-ai-hardware-matrix"
              target="_blank"
              rel="noreferrer"
              className="icon-btn"
            >
              <Github size={14} />
              <span>GitHub</span>
            </a>

            <a
              href={nl.subscribeUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              <span>{nl.shortCta}</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </header>
    </>
  );
}
