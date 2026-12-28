import { describe, expect, it } from 'vitest';
import palettes from '../../../tokens/dist/palettes.json' with { type: 'json' };
import { checkTheme, colorDistance, contrastRatio } from '../src/theme.js';

const base = palettes.base.light;

describe('theme check', () => {
  it('calculates the WCAG contrast ratio', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#ffffff', '#777777')).toBeCloseTo(4.48, 2);
  });

  it('calculates the CIEDE2000 distance of the published reference pairs', () => {
    expect(colorDistance('#ffffff', '#ffffff')).toBe(0);
    expect(colorDistance('#000000', '#ffffff')).toBeCloseTo(100, 1);
    expect(colorDistance('#ff0000', '#00ff00')).toBeCloseTo(86.61, 1);
    expect(colorDistance('#0000ff', '#ff0000')).toBeCloseTo(52.88, 1);
  });

  it('accepts each published theme', () => {
    for (const [look, modes] of Object.entries(palettes)) {
      for (const [mode, colors] of Object.entries(modes)) expect(checkTheme(colors), `${look} ${mode}`).toEqual([]);
    }
  });

  it('names the cause and the limit of a mistake', () => {
    expect(checkTheme({ ...base, muted: '#aab4be' })).toContainEqual(
      expect.stringMatching(/^muted on bg has contrast \d\.\d\d\. The minimum is 4\.5\.$/),
    );
  });

  it('refuses an interaction or a data series that looks like an alarm', () => {
    expect(checkTheme({ ...base, accent: base.danger }).join('\n')).toMatch(/accent is too near danger/);
    expect(checkTheme({ ...base, chart: base.success }).join('\n')).toMatch(/chart is too near success/);
  });

  it('refuses two states with almost the same color, also for major', () => {
    expect(checkTheme({ ...base, major: base.warning }).join('\n')).toMatch(/major is too near warning: distance 0\.0\. The minimum is 8\./);
    expect(checkTheme({ ...base, major: base.success }).join('\n')).toMatch(/major is too near success: distance 0\.0\. The minimum is 20\./);
    expect(checkTheme({ ...base, danger: base.major }).join('\n')).toMatch(/danger is too near major: distance 0\.0\. The minimum is 8\./);
  });

  it('finds series that look the same with a color vision deficiency', () => {
    const problems = checkTheme({ ...base, 'chart-3': '#125ad7', chart: '#6b46d8' });
    expect(problems.join('\n')).toMatch(/with (protanopia|deuteranopia)/);
  });

  it('names a role that the theme does not supply', () => {
    const { warning, ...rest } = base;
    expect(warning).toBeTruthy();
    expect(() => checkTheme(rest as typeof base)).toThrow('checkTheme: the theme has no color "warning". Supply all roles of ThemeColors.');
  });

  it('refuses a value that is not a six-digit color', () => {
    expect(() => contrastRatio('red', '#ffffff')).toThrow('"red" is not a color with six digits. Use a value such as #125ad7.');
  });
});
