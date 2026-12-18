import { useEffect, useState } from 'react';

export interface ChartTheme {
  text: string;
  grid: string;
  surface: string;
  tooltipText: string;
  accent: string;
  neutrals: [string, string];
  font: string;
}

const FONT = "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace";

const LIGHT: ChartTheme = {
  text: '#77746c',
  grid: 'rgba(29, 29, 27, 0.08)',
  surface: '#ffffff',
  tooltipText: '#1d1d1b',
  accent: '#2f5d9a',
  neutrals: ['#9a978f', '#cdcac4'],
  font: FONT,
};

const DARK: ChartTheme = {
  text: '#9a978f',
  grid: 'rgba(247, 246, 243, 0.08)',
  surface: '#1d1d1b',
  tooltipText: '#f7f6f3',
  accent: '#86a5d6',
  neutrals: ['#77746c', '#43423d'],
  font: FONT,
};

/** Chart colors that follow the system light/dark setting, like the rest of the app. */
export function useChartTheme(): ChartTheme {
  const query = '(prefers-color-scheme: dark)';
  const [dark, setDark] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return dark ? DARK : LIGHT;
}
