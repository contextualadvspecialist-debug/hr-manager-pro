/**
 * Calculates a hover color by darkening or lightening a hex color.
 * @param hex The hex color string (e.g., "#RRGGBB").
 * @param amount The percentage to change. Negative values darken, positive lighten.
 * @returns The new hex color string for the hover state.
 */
export const calculateHoverColor = (hex: string, amount: number = -20): string => {
  let usePound = false;
  if (hex[0] === "#") {
    hex = hex.slice(1);
    usePound = true;
  }
  const num = parseInt(hex, 16);
  let r = (num >> 16) + amount;
  if (r > 255) r = 255;
  else if (r < 0) r = 0;
  let g = ((num >> 8) & 0x00FF) + amount; // Corrected from `b` to `g`
  if (g > 255) g = 255;
  else if (g < 0) g = 0;
  let b = (num & 0x0000FF) + amount; // Corrected from `g` to `b`
  if (b > 255) b = 255;
  else if (b < 0) b = 0;
  
  const toHex = (c: number) => ('00' + c.toString(16)).slice(-2);
  
  return (usePound ? "#" : "") + toHex(r) + toHex(g) + toHex(b); // Corrected order
};

/**
 * Converts a HEX color to an RGBA string.
 * @param hex The hex color string (e.g., "#RRGGBB").
 * @param alpha The alpha transparency value (0 to 1).
 * @returns The RGBA color string.
 */
export const hexToRgba = (hex: string, alpha: number = 1): string => {
  const hexValue = hex.startsWith('#') ? hex.slice(1) : hex;
  const bigint = parseInt(hexValue, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * Calculates all derived theme colors for neumorphism based on a single base color.
 * @param baseColor The base hex color for the theme.
 * @param themeType 'light' or 'dark'.
 * @returns An object with all calculated color properties for the theme.
 */
export const calculateNeumorphicProperties = (baseColor: string, themeType: 'light' | 'dark') => {
    const isLight = themeType === 'light';
    
    // Determine luminance to decide text color
    const hex = baseColor.slice(1);
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    let textPrimary, textSecondary, badgeText;
    if (luminance > 0.5) { // It's a light background
        textPrimary = '#31363c';
        textSecondary = '#5a6168';
        badgeText = '#31363c';
    } else { // It's a dark background
        textPrimary = '#E0E0E0';
        textSecondary = '#B0B0B0';
        badgeText = '#31363c'; // Keep badge text dark for contrast on bright badges
    }

    // Shadow calculation amounts depend on the theme type
    const shadowLightAmount = isLight ? 25 : 15;
    const shadowDarkAmount = isLight ? -35 : -15;
    const borderAmount = isLight ? -20 : -10;

    return {
        base: baseColor,
        textPrimary,
        textSecondary,
        badgeText,
        shadowLight: calculateHoverColor(baseColor, shadowLightAmount),
        shadowDark: calculateHoverColor(baseColor, shadowDarkAmount),
        borderColor: calculateHoverColor(baseColor, borderAmount),
    };
};