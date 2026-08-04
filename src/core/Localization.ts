/**
 * Localization.ts — Bilingual Khmer (🇰🇭) / English (🇬🇧) localization manager.
 *
 * Manages user language preference, persists choice in localStorage,
 * and provides translation lookup (`t`) for UI text, NPC dialogue, and Relics lore.
 */

import type { EventBus } from './Context';

export type Language = 'kh' | 'en';

const TRANSLATIONS: Record<Language, Record<string, string>> = {
  kh: {
    'settings.title': 'ការកំណត់ហ្គេម (Game Settings)',
    'settings.lang': 'ភាសា (Language)',
    'settings.lang.kh': '🇰🇭 ភាសាខ្មែរ',
    'settings.lang.en': '🇬🇧 English',
    'settings.volume': 'កម្រិតសំឡេង (Master Volume)',
    'settings.sensitivity': 'ល្បឿនកណ្តុរ (Mouse Sensitivity)',
    'settings.quality': 'គុណភាពក្រាហ្វិក (Graphics Quality)',
    'settings.close': 'បិទការកំណត់ (Close) [ESC]',
    'menu.play': 'ចូលលេង (Click to Play)',
    'menu.specs': '🖥️ តម្រូវការប្រព័ន្ធ (System Specs)',
    'menu.eyebrow': 'សៀមរាប · ផ្លូវជាតិលេខ ៦ (Siem Reap · National Road 6)',
    'menu.foot': 'កណ្តុររបស់អ្នកត្រូវបានចាប់។ ចុច ESC ដើម្បីដោះលែង។ (Press ESC to release cursor)',
    'menu.paused.eyebrow': 'ការផ្អាក (Paused)',
    'menu.paused.title': 'សម្រាកបន្តិចសិន (TAKE A BREATH)',
    'menu.paused.cta': 'ចូលលេងវិញ (Click to Resume)',
    'menu.paused.foot': 'ភូមិអង្គរកំពុងរង់ចាំអ្នក។ (The town is waiting exactly where you left it.)',
    'menu.retry.eyebrow': 'ជិតដល់ហើយ (Almost there)',
    'menu.retry.title': 'ចុចម្ដងទៀត (ONE MORE CLICK)',
    'menu.retry.cta': 'ចុចដើម្បីមើលជុំវិញ (Click to look around)',
    'menu.retry.foot': 'Browser របស់អ្នកកំពុងចាប់កណ្តុរ។ ចុចម្តងទៀតដើម្បីចូលទៅកាន់ហ្គេម។',
    'specs.title': 'តម្រូវការប្រព័ន្ធលេងហ្គេម (System Requirements)',
    'specs.subtitle': 'លក្ខណៈបច្ចេកទេស Hardware & Software សម្រាប់ដំណើរការហ្គេម Phum Angkor 3D',
    'relics.title': 'វត្ថុបុរាណស័ក្តិសិទ្ធិ (Sacred Relic)',
    'relics.lore.kh': '📜 ប្រវត្តិសាស្ត្រខ្មែរ៖',
    'yant.title': 'គូរយ័ន្តស័ក្តិសិទ្ធិ (Trace Yantra Seal)',
    'calendar.era': 'ព.ស. ២០៦៨',
    'camera.mode.1st': '👁️ មុំមើលទី ១ [V]',
    'camera.mode.3rd': '👤 មុំមើលទី ៣ [V]',
    'hud.specs': '🖥️ SPECS'
  },
  en: {
    'settings.title': 'Game Settings',
    'settings.lang': 'Language',
    'settings.lang.kh': '🇰🇭 Khmer',
    'settings.lang.en': '🇬🇧 English',
    'settings.volume': 'Master Volume',
    'settings.sensitivity': 'Mouse Sensitivity',
    'settings.quality': 'Graphics Quality',
    'settings.close': 'Close [ESC]',
    'menu.play': 'Click to Play',
    'menu.specs': '🖥️ System Specs',
    'menu.eyebrow': 'Siem Reap · National Road 6',
    'menu.foot': 'Your mouse will be captured. Press Esc to let it go.',
    'menu.paused.eyebrow': 'Paused',
    'menu.paused.title': 'TAKE A BREATH',
    'menu.paused.cta': 'Click to resume',
    'menu.paused.foot': 'The town is waiting exactly where you left it.',
    'menu.retry.eyebrow': 'Almost there',
    'menu.retry.title': 'ONE MORE CLICK',
    'menu.retry.cta': 'Click to look around',
    'menu.retry.foot': 'Your browser held on to the cursor. Clicking again hands it over.',
    'specs.title': 'System Requirements',
    'specs.subtitle': 'Hardware & Software Specifications for Phum Angkor 3D',
    'relics.title': 'Sacred Relic',
    'relics.lore.kh': '📜 Khmer Heritage:',
    'yant.title': 'Trace Yantra Seal',
    'calendar.era': 'B.E. 2068',
    'camera.mode.1st': '👁️ 1st Person [V]',
    'camera.mode.3rd': '👤 3rd Person [V]',
    'hud.specs': '🖥️ SPECS'
  }
};

export class LocalizationManager {
  private currentLang: Language = 'kh';
  private bus: EventBus | null = null;

  constructor() {
    try {
      const saved = localStorage.getItem('phum_angkor_lang');
      if (saved === 'kh' || saved === 'en') {
        this.currentLang = saved;
      }
    } catch {
      // Ignore localStorage error in private browsing / SSR
    }
  }

  setEventBus(bus: EventBus): void {
    this.bus = bus;
  }

  get lang(): Language {
    return this.currentLang;
  }

  setLanguage(lang: Language): void {
    if (this.currentLang === lang) return;
    this.currentLang = lang;
    try {
      localStorage.setItem('phum_angkor_lang', lang);
    } catch {
      // Ignore
    }
    if (this.bus) {
      this.bus.emit('language:changed', { lang });
    }
  }

  isKhmer(): boolean {
    return this.currentLang === 'kh';
  }

  t(key: string, defaultText?: string): string {
    const dict = TRANSLATIONS[this.currentLang];
    if (dict && dict[key]) {
      return dict[key];
    }
    const fallback = TRANSLATIONS.en[key] || TRANSLATIONS.kh[key];
    if (fallback) return fallback;
    return defaultText ?? key;
  }
}

export const i18n = new LocalizationManager();
