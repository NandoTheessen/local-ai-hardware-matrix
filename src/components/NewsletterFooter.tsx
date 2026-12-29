import { ArrowUpRight } from 'lucide-react';
import { Lang } from '../data/types';
import { NEWSLETTER, UI_STRINGS } from '../i18n/translations';

interface NewsletterFooterProps {
  lang: Lang;
}

export function NewsletterFooter({ lang }: NewsletterFooterProps) {
  const t = UI_STRINGS[lang];

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <p className="kicker">PRIVATE AI · EN & DE</p>
            <h3 style={{ margin: '0 0 8px', fontSize: 22, letterSpacing: '-0.02em' }}>
              {t.footerTwinTitle}
            </h3>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14.5 }}>{t.footerSubNote}</p>
          </div>

          <div className={`nl-card ${lang === 'en' ? 'featured' : ''}`}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--vermilion)', fontWeight: 600 }}>
              100% ENGLISH · SUBSTACK
            </span>
            <h4>Nando on AI</h4>
            <p>{NEWSLETTER.en.tagline}</p>
            <a
              href={NEWSLETTER.en.subscribeUrl}
              target="_blank"
              rel="noreferrer"
              className={lang === 'en' ? 'btn-primary' : 'btn-secondary'}
              style={{ alignSelf: 'flex-start' }}
            >
              <span>{NEWSLETTER.en.ctaButton}</span>
              <ArrowUpRight size={14} />
            </a>
          </div>

          <div className={`nl-card ${lang === 'de' ? 'featured' : ''}`}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--vermilion)', fontWeight: 600 }}>
              100 % DEUTSCH · SUBSTACK
            </span>
            <h4>Nando on KI</h4>
            <p>{NEWSLETTER.de.tagline}</p>
            <a
              href={NEWSLETTER.de.subscribeUrl}
              target="_blank"
              rel="noreferrer"
              className={lang === 'de' ? 'btn-primary' : 'btn-secondary'}
              style={{ alignSelf: 'flex-start' }}
            >
              <span>{NEWSLETTER.de.ctaButton}</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <div>
            {t.footerDevWire}{' '}
            <a href="https://devwire.technology" target="_blank" rel="noreferrer">
              https://devwire.technology
            </a>
          </div>

          <div className="footer-links">
            <a
              href="https://github.com/NandoTheessen/local-ai-hardware-matrix"
              target="_blank"
              rel="noreferrer"
            >
              {t.footerRepo}
            </a>
            <a href="https://x.com/goonishx" target="_blank" rel="noreferrer">
              X (@goonishx)
            </a>
            <a href="https://www.youtube.com/@nandotheessen" target="_blank" rel="noreferrer">
              YouTube (@nandotheessen)
            </a>
            <a href="https://devwire.technology/impressum" target="_blank" rel="noreferrer">
              {lang === 'de' ? 'Impressum' : 'Legal notice'}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
