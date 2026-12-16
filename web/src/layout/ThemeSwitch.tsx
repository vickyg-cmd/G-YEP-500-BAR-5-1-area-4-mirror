import { Monitor, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTexts } from '../translations/use-texts.ts';
import { applyTheme, readTheme, THEMES, type Theme } from './theme.ts';

const ICONS = { system: Monitor, light: Sun, dark: Moon };

export function ThemeSwitch() {
  const texts = useTexts();
  const [theme, setTheme] = useState<Theme>(readTheme);

  function choose(next: Theme) {
    applyTheme(next);
    setTheme(next);
  }

  return (
    <fieldset className="theme-switch">
      <legend className="visually-hidden">{texts.navigation.theme}</legend>
      {THEMES.map((option) => {
        const Icon = ICONS[option];
        return (
          <button
            key={option}
            type="button"
            className="theme-switch__option"
            aria-pressed={theme === option}
            aria-label={texts.navigation.themes[option]}
            title={texts.navigation.themes[option]}
            onClick={() => choose(option)}
          >
            <Icon size={16} aria-hidden="true" />
          </button>
        );
      })}
    </fieldset>
  );
}
