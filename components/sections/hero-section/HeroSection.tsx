'use client';
import { useLanguage } from '../../LanguageProvider';
import Character from './Character';
export default function HeroSection() {
  const { t } = useLanguage();
    return <section tabIndex={0} aria-label={t("Inicio")} id="inicio" className="hero">
    <div className="content hero-content">
    <Character />
    <div className="hero-title">
    <h1>Francisco<br />Espinoza</h1>
    <p>Web developer <span>/</span> Graphic Designer</p>
    </div>
    </div>
    </section>;
}

