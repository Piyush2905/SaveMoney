export const palette = {
  ivory: '#F6F1E8',
  ivorySoft: '#FBF8F1',
  white: '#FFFFFF',
  teal900: '#0A3B3A',
  teal700: '#0F5A58',
  teal600: '#14726F',
  gold500: '#B58A44',
  gold400: '#CEA45C',
  green500: '#3C8A5D',
  red500: '#B24F4F',
  slate900: '#1F2A2E',
  slate700: '#475962',
  slate500: '#6C7A82',
  border: '#E8E0D2',
} as const;

export type AppTheme = {
  mode: 'light' | 'dark';
  colors: {
    background: string;
    surface: string;
    surfaceAlt: string;
    text: string;
    textMuted: string;
    primary: string;
    secondary: string;
    positive: string;
    danger: string;
    border: string;
    cardShadow: string;
    bannerBg: string;
  };
  spacing: (value: number) => number;
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  typography: {
    heading: string;
    body: string;
  };
};

const spacing = (value: number) => value * 8;

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: {
    background: palette.ivorySoft,
    surface: palette.white,
    surfaceAlt: palette.ivory,
    text: palette.slate900,
    textMuted: palette.slate700,
    primary: palette.teal700,
    secondary: palette.gold500,
    positive: palette.green500,
    danger: palette.red500,
    border: palette.border,
    cardShadow: 'rgba(26, 34, 36, 0.08)',
    bannerBg: '#F2ECE1',
  },
  spacing,
  radius: {
    sm: 10,
    md: 14,
    lg: 20,
    xl: 28,
  },
  typography: {
    heading: 'PlayfairDisplay_600SemiBold',
    body: 'Inter_400Regular',
  },
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: {
    background: '#11201F',
    surface: '#17302E',
    surfaceAlt: '#21413F',
    text: '#FDF7EB',
    textMuted: '#D9D2C7',
    primary: '#4FBAB3',
    secondary: '#E0B166',
    positive: '#7BC58E',
    danger: '#D57F7F',
    border: '#355352',
    cardShadow: 'rgba(0, 0, 0, 0.35)',
    bannerBg: '#1E3937',
  },
  spacing,
  radius: {
    sm: 10,
    md: 14,
    lg: 20,
    xl: 28,
  },
  typography: {
    heading: 'PlayfairDisplay_600SemiBold',
    body: 'Inter_400Regular',
  },
};

