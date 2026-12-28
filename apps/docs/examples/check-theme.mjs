import colors from '@signal/ui/colors.json' with { type: 'json' };
import { checkTheme } from '@signal/ui/theme';

const harbor = {
  light: { ...colors.base.light, accent: '#0b4a63' },
  dark: { ...colors.base.dark, accent: '#a6dcf2' },
};
export const problems = [...checkTheme(harbor.light), ...checkTheme(harbor.dark)];

// A red accent looks like an alarm.
export const rejected = checkTheme({ ...colors.base.light, accent: '#b01f2e' });
