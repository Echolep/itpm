// context/ThemeContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';

type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeContextType {
  isDarkMode: boolean;
  themePreference: ThemePreference;
  setThemePreference: (preference: ThemePreference) => void;
  colors: typeof COLORS;
}

const COLORS = {
  primary: '#2196F3',
  secondary: '#4CAF50',
  accent: '#FF4081',
  warning: '#FFC107',
  error: '#FF5252',
  background: '#F5F7FA',
  surface: '#FFFFFF',
  text: {
    primary: '#1A1A1A',
    secondary: '#757575',
    light: '#FFFFFF',
  },
  gradient: {
    start: '#2196F3',
    end: '#1976D2',
    accent: '#64B5F6',
    darkStart: '#1E3A8A',
    darkEnd: '#1E40AF',
  },
  overlay: 'rgba(0, 0, 0, 0.05)',
  darkBackground: '#121212',
  darkSurface: '#1E1E1E',
  darkText: {
    primary: '#E0E0E0',
    secondary: '#B0B0B0',
  },
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themePreference, setThemePreference] = useState<ThemePreference>('system');
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    loadThemePreference();
  }, []);

  useEffect(() => {
    updateTheme();
  }, [themePreference, systemColorScheme]);

  const loadThemePreference = async () => {
    try {
      const savedPreference = await AsyncStorage.getItem('themePreference');
      if (savedPreference) {
        setThemePreference(savedPreference as ThemePreference);
      }
    } catch (error) {
      console.error('Error loading theme preference:', error);
    }
  };

  const updateTheme = () => {
    if (themePreference === 'system') {
      setIsDarkMode(systemColorScheme === 'dark');
    } else {
      setIsDarkMode(themePreference === 'dark');
    }
  };

  const handleSetThemePreference = async (preference: ThemePreference) => {
    try {
      await AsyncStorage.setItem('themePreference', preference);
      setThemePreference(preference);
    } catch (error) {
      console.error('Error saving theme preference:', error);
    }
  };

  const colors = {
    ...COLORS,
    background: isDarkMode ? COLORS.darkBackground : COLORS.background,
    surface: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    text: {
      ...COLORS.text,
      primary: isDarkMode ? COLORS.darkText.primary : COLORS.text.primary,
      secondary: isDarkMode ? COLORS.darkText.secondary : COLORS.text.secondary,
    },
  };

  return (
    <ThemeContext.Provider
      value={{
        isDarkMode,
        themePreference,
        setThemePreference: handleSetThemePreference,
        colors,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};