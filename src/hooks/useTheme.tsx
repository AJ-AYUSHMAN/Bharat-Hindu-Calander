import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { MD3LightTheme, MD3DarkTheme, MD3Theme } from 'react-native-paper';
import { getThemePreference, setThemePreference as saveThemePreference, AppTheme } from '../services/storage';

// Beautiful Saffron & Gold Palette for Material 3
const customColorsLight = {
  primary: '#E65100', // Deep Saffron
  onPrimary: '#FFFFFF',
  primaryContainer: '#FFE0B2',
  onPrimaryContainer: '#3E1100',
  secondary: '#FF8F00', // Golden Orange
  onSecondary: '#FFFFFF',
  secondaryContainer: '#FFECB3',
  onSecondaryContainer: '#2D1E00',
  tertiary: '#F57F17', // Gold Yellow
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFF9C4',
  onTertiaryContainer: '#252100',
  background: '#FFFDF9', // Warm ivory
  surface: '#FFFFFF',
  surfaceVariant: '#F6EFE5', // Soft warm background for cards
  onSurface: '#1D1B1E',
  onSurfaceVariant: '#4E453E',
  outline: '#7F756F',
  outlineVariant: '#D1C4BC',
};

const customColorsDark = {
  primary: '#FF9100', // Vibrant Saffron
  onPrimary: '#4D1D00',
  primaryContainer: '#6E2C00',
  onPrimaryContainer: '#FFE0B2',
  secondary: '#FFB300', // Saffron Amber
  onSecondary: '#4A3300',
  secondaryContainer: '#694A00',
  onSecondaryContainer: '#FFD54F',
  tertiary: '#FFEE58', // Light Gold
  onTertiary: '#3A3300',
  tertiaryContainer: '#544A00',
  onTertiaryContainer: '#FFF176',
  background: '#121110', // Dark Charcoal/Clay
  surface: '#1A1817', // Warm dark card
  surfaceVariant: '#2D2724',
  onSurface: '#ECE0DB',
  onSurfaceVariant: '#D0C4BE',
  outline: '#9A8E89',
  outlineVariant: '#4E4440',
};

export const CustomLightTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...customColorsLight,
  },
};

export const CustomDarkTheme: MD3Theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...customColorsDark,
  },
};

interface ThemeContextType {
  themePreference: AppTheme;
  setTheme: (theme: AppTheme) => Promise<void>;
  isDarkMode: boolean;
  theme: MD3Theme;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themePreference, setThemePreferenceState] = useState<AppTheme>('system');
  const systemColorScheme = useColorScheme();

  // Load saved preference on mount
  useEffect(() => {
    async function loadTheme() {
      const pref = await getThemePreference();
      setThemePreferenceState(pref);
    }
    loadTheme();
  }, []);

  const setTheme = async (pref: AppTheme) => {
    setThemePreferenceState(pref);
    await saveThemePreference(pref);
  };

  const isDarkMode = themePreference === 'system' 
    ? systemColorScheme === 'dark' 
    : themePreference === 'dark';

  const theme = isDarkMode ? CustomDarkTheme : CustomLightTheme;

  return (
    <ThemeContext.Provider value={{ themePreference, setTheme, isDarkMode, theme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
