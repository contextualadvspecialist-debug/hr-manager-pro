
import { useState, useEffect, useCallback } from 'react';
import { calculateHoverColor, calculateNeumorphicProperties } from '../utils/color';

type Theme = 'light' | 'dark';

const DEFAULT_LIGHT_BASE = '#E0E5EC';
const DEFAULT_DARK_BASE = '#31363c';
const DEFAULT_ACCENT = '#4ECDC4';

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
    return 'light';
  });

  const [accentColor, setAccentColor] = useState(() => localStorage.getItem('accentColor') || DEFAULT_ACCENT);
  const [lightBaseColor, setLightBaseColor] = useState(() => localStorage.getItem('lightBaseColor') || DEFAULT_LIGHT_BASE);
  const [darkBaseColor, setDarkBaseColor] = useState(() => localStorage.getItem('darkBaseColor') || DEFAULT_DARK_BASE);

  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const newTheme = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', newTheme);
      return newTheme;
    });
  }, []);

  const handleResetColors = useCallback(() => {
    setAccentColor(DEFAULT_ACCENT);
    setLightBaseColor(DEFAULT_LIGHT_BASE);
    setDarkBaseColor(DEFAULT_DARK_BASE);
  }, []);

  // Apply CSS variables whenever theme or colors change
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);

    const colors = calculateNeumorphicProperties(theme === 'light' ? lightBaseColor : darkBaseColor, theme);
    const root = document.documentElement;
    root.style.setProperty('--color-base', colors.base);
    root.style.setProperty('--color-text-primary', colors.textPrimary);
    root.style.setProperty('--color-text-secondary', colors.textSecondary);
    root.style.setProperty('--color-shadow-light', colors.shadowLight);
    root.style.setProperty('--color-shadow-dark', colors.shadowDark);
    root.style.setProperty('--color-border', colors.borderColor);
    root.style.setProperty('--color-accent', accentColor);
    root.style.setProperty('--color-accent-hover', calculateHoverColor(accentColor, -10));
    root.style.setProperty('--color-badge-text', colors.badgeText);

    localStorage.setItem('accentColor', accentColor);
    localStorage.setItem('lightBaseColor', lightBaseColor);
    localStorage.setItem('darkBaseColor', darkBaseColor);
  }, [theme, accentColor, lightBaseColor, darkBaseColor]);

  return {
    theme,
    accentColor,
    setAccentColor,
    lightBaseColor,
    setLightBaseColor,
    darkBaseColor,
    setDarkBaseColor,
    toggleTheme,
    handleResetColors,
  };
};
