import { el } from './Menu';
import type { GameContext } from '../core/Context';

const KHMER_MONTHS = [
  'មិគសិរ (Mikase)', 'បុស្ស (Buss)', 'មាឃ (Meak)', 'ផល្គុន (Phalkun)',
  'ចេត្រ (Chet)', 'ពិសាខ (Pisakh)', 'ជេស្ឋ (Jesth)', 'អាសាឍ (Asadh)',
  'ស្រាពណ៍ (Srapod)', 'ភទ្របទ (Phatrabot)', 'អស្សុជ (Assoch)', 'កត្តិក (Kattik)'
];

const KHMER_NUMS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

function toKhmerNum(num: number): string {
  return num
    .toString()
    .split('')
    .map((c) => {
      const idx = parseInt(c, 10);
      return isNaN(idx) ? c : KHMER_NUMS[idx];
    })
    .join('');
}

/**
 * Calendar & Time HUD (ប្រព័ន្ធប្រតិទិនខ្មែរ និងនាឡិកា ១ នាទី = ១ ម៉ោង)
 *
 * Displays:
 * - Real-time synced In-Game Time (1 real minute = 1 in-game hour)
 * - Khmer Lunar Month & Day counter
 * - Time-of-day period icon and label (Dawn, Day, Dusk, Night)
 * - Banner notifications on Dawn / Nightfall transitions
 */
export class CalendarHUD {
  readonly root: HTMLElement;
  private timeText: HTMLElement;
  private dateText: HTMLElement;
  private periodBadge: HTMLElement;
  private banner: HTMLElement;

  private currentDay = 1;
  private currentMonthIdx = 2; // Default starting in Meak (មាឃ)
  private lastHour = 6;
  private lastPeriod = 'dawn';
  private bannerTimer = 0;

  constructor(private ctx: GameContext) {
    this.root = el('div', 'pt-calendar-hud');

    const topBar = el('div', 'pt-calendar-hud__top');
    this.periodBadge = el('span', 'pt-calendar-hud__period', '🌅 ព្រឹកព្រហាម (Dawn)');
    this.timeText = el('span', 'pt-calendar-hud__time', '០៦:០០ ព្រឹក · 06:00 AM');
    topBar.appendChild(this.periodBadge);
    topBar.appendChild(this.timeText);

    this.dateText = el('div', 'pt-calendar-hud__date', `ថ្ងៃទី ${toKhmerNum(1)} · ខែ${KHMER_MONTHS[this.currentMonthIdx]} · ព.ស. ១៩៧៨ (1434 CE)`);

    this.banner = el('div', 'pt-calendar-hud__banner');
    this.banner.style.display = 'none';

    this.root.appendChild(topBar);
    this.root.appendChild(this.dateText);
    this.root.appendChild(this.banner);

    ctx.tick((dt) => {
      this.updateClock(dt);
    });
  }

  private updateClock(dt: number): void {
    const timeOfDay = this.ctx.env.timeOfDay;
    const intHour = Math.floor(timeOfDay);
    const minute = Math.floor((timeOfDay - intHour) * 60);

    // Check midnight wrap for day advance
    if (this.lastHour > 22 && intHour < 2) {
      this.currentDay++;
      if (this.currentDay > 30) {
        this.currentDay = 1;
        this.currentMonthIdx = (this.currentMonthIdx + 1) % KHMER_MONTHS.length;
      }
      this.dateText.textContent = `ថ្ងៃទី ${toKhmerNum(this.currentDay)} · ខែ${KHMER_MONTHS[this.currentMonthIdx]} · ព.ស. ១៩៧៨ (1434 CE)`;
    }
    this.lastHour = intHour;

    // Determine period
    let period = 'day';
    let icon = '☀️';
    let label = 'ថ្ងៃត្រង់ (Day)';
    if (timeOfDay >= 5.0 && timeOfDay < 8.0) {
      period = 'dawn';
      icon = '🌅';
      label = 'ព្រឹកព្រហាម (Dawn)';
    } else if (timeOfDay >= 8.0 && timeOfDay < 17.0) {
      period = 'day';
      icon = '☀️';
      label = 'ថ្ងៃត្រង់ (Day)';
    } else if (timeOfDay >= 17.0 && timeOfDay < 19.0) {
      period = 'dusk';
      icon = '🌇';
      label = 'ព្រលប់ (Dusk)';
    } else {
      period = 'night';
      icon = '🌙';
      label = 'រាត្រីកាល (Night)';
    }

    if (period !== this.lastPeriod) {
      this.triggerTransitionBanner(period);
      this.lastPeriod = period;
    }

    this.periodBadge.textContent = `${icon} ${label}`;

    // 12-hour format string
    const ampmKh = timeOfDay >= 12 && timeOfDay < 24 ? 'ល្ងាច' : 'ព្រឹក';
    const ampmEn = timeOfDay >= 12 && timeOfDay < 24 ? 'PM' : 'AM';
    let h12 = intHour % 12;
    if (h12 === 0) h12 = 12;

    const hPad = h12 < 10 ? `0${h12}` : `${h12}`;
    const mPad = minute < 10 ? `0${minute}` : `${minute}`;

    const khTime = `${toKhmerNum(h12)}:${toKhmerNum(minute)} ${ampmKh}`;
    const enTime = `${hPad}:${mPad} ${ampmEn}`;
    this.timeText.textContent = `${khTime} · ${enTime}`;

    // Handle banner display timer
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.banner.style.display = 'none';
      }
    }
  }

  private triggerTransitionBanner(period: string): void {
    if (period === 'night') {
      this.banner.textContent = '🌙 រាត្រីកាលបានចូលមកដល់ - ប្រុងប្រយ័ត្នក្រាស៊ូ និងវិញ្ញាណរាត្រី!';
      this.banner.className = 'pt-calendar-hud__banner pt-calendar-hud__banner--night';
      this.banner.style.display = 'block';
      this.bannerTimer = 6.0;
      this.ctx.events.emit('ui:chime');
    } else if (period === 'dawn') {
      this.banner.textContent = '🌅 អរុណសួស្ដី - ព្រះអាទិត្យរះលើភូមិអង្គរ!';
      this.banner.className = 'pt-calendar-hud__banner pt-calendar-hud__banner--dawn';
      this.banner.style.display = 'block';
      this.bannerTimer = 6.0;
      this.ctx.events.emit('ui:chime');
    }
  }

  dispose(): void {
    this.root.remove();
  }
}
