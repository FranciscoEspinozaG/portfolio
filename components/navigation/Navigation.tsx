'use client';
import { useLanguage } from '../LanguageProvider';
import './navigation.css';

import { useEffect, useState } from 'react';
import { sections } from '../../data/portfolio';

export default function Navigation() {
  const { t, language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
    const syncTheme = () => {
      const theme = document.documentElement.dataset.theme;
      setDarkMode(theme ? theme === 'dark' : systemTheme.matches);
    };
    syncTheme();
    systemTheme.addEventListener('change', syncTheme);
    return () => systemTheme.removeEventListener('change', syncTheme);
  }, []);

  function toggleTheme() {
    const theme = darkMode ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    setDarkMode(theme === 'dark');
    try { localStorage.setItem('portfolio-theme', theme); } catch {}
  }

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-35% 0px -35% 0px' });
    document.querySelectorAll('main > section').forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    if (open) document.body.style.overflow = 'hidden';
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <>
      <div className="display-controls">
        <div className="language-switch" role="group" aria-label={language === 'en' ? 'Language' : 'Idioma'}>
          <button type="button" lang="es" aria-label="Español" aria-pressed={language === 'es'} onClick={() => setLanguage('es')}>ES</button>
          <span aria-hidden="true">/</span>
          <button type="button" lang="en" aria-label="English" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
        </div>
        <button className="theme-toggle" type="button" aria-label={t('Modo oscuro')} aria-pressed={darkMode} onClick={toggleTheme}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {darkMode ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
              </>
            ) : (
              <path d="M20.9 13.4A9 9 0 0 1 10.6 3.1 9 9 0 1 0 20.9 13.4Z" />
            )}
          </svg>
        </button>
      </div>
      <a className="skip-link" href="#acerca">{t("Saltar al contenido")}</a>
      <button className={`menu-toggle ${open ? 'is-open' : ''}`}
        aria-label={open ? t('Cerrar menú') : t('Abrir menú')} aria-expanded={open}
        aria-controls="navigation" onClick={() => setOpen(!open)}>
        <span /><span /><span />
      </button>
      {open && <button className="menu-backdrop" aria-label={t("Cerrar menú")} onClick={() => setOpen(false)} />}
      <nav id="navigation" aria-label={t("Navegación principal")} className={open ? 'navigation open' : 'navigation'}>
        {sections.map(({ id, label }) => (
          <a key={id} href={`#${id}`} className={active === id ? 'active' : ''}
            aria-current={active === id ? 'location' : undefined} onClick={() => setOpen(false)}>
            {t(label)}
          </a>
        ))}
      </nav>
    </>
  );
}
