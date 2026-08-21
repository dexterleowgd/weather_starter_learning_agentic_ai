import { useEffect, useState } from 'react';

const themes = [
  { id: 'apple', label: 'Apple' },
  { id: 'tropical', label: 'Tropical Glass' },
  { id: 'sunrise', label: 'Sunrise Paper' },
  { id: 'station', label: 'Weather Station' },
  { id: 'noir', label: 'Monsoon Noir' },
  { id: 'radar', label: 'Storm Radar' },
] as const;

type ThemeId = (typeof themes)[number]['id'];

const STORAGE_KEY = 'weather-starter-theme';

function isThemeId(value: string | null): value is ThemeId {
  return themes.some((theme) => theme.id === value);
}

function getInitialTheme(): ThemeId {
  const savedTheme = window.localStorage.getItem(STORAGE_KEY);
  return isThemeId(savedTheme) ? savedTheme : 'apple';
}

export function ThemeSelector() {
  const [theme, setTheme] = useState<ThemeId>(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  return (
    <label className="theme-selector fixed right-4 top-4 z-[1200] flex items-center gap-2 rounded-full border border-white/15 bg-black/20 py-1.5 pl-3 pr-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70 shadow-lg shadow-black/10 backdrop-blur-2xl">
      <span>Theme</span>
      <select
        value={theme}
        onChange={(event) => setTheme(event.target.value as ThemeId)}
        aria-label="Visual theme"
        className="theme-selector__select cursor-pointer rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold normal-case tracking-normal text-white outline-none"
      >
        {themes.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
