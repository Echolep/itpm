// context/ThemeContext.js
import React, { createContext, useState, useEffect, useContext } from 'react';
import { Appearance } from 'react-native'; // To get system preference
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define the shape of the context data
const ThemeContext = createContext({
  isDarkMode: false,
  toggleTheme: () => {}, // Placeholder function
  themePreference: 'system', // 'light', 'dark', 'system'
  setThemePreference: (pref) => {}, // Placeholder function
});

// Custom hook to use the ThemeContext easily
export const useTheme = () => useContext(ThemeContext);

// The provider component that will wrap your app
export const ThemeProvider = ({ children }) => {
  const [themePreference, setThemePreferenceState] = useState('system'); // 'light', 'dark', 'system'
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Load saved preference and set initial theme
  useEffect(() => {
    const loadSettings = async () => {
      const savedPreference = await AsyncStorage.getItem('themePreference');
      const preference = savedPreference || 'system';
      setThemePreferenceState(preference);
      updateTheme(preference); // Set initial theme based on loaded preference
    };
    loadSettings();

    // Listener for system theme changes
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      // Only update if preference is 'system'
      if (themePreference === 'system') {
        setIsDarkMode(colorScheme === 'dark');
      }
    });

    return () => subscription.remove(); // Clean up listener
  }, [themePreference]); // Rerun effect if preference changes

  // Function to update theme based on preference
  const updateTheme = (preference) => {
    const systemColorScheme = Appearance.getColorScheme(); // 'light' or 'dark'
    if (preference === 'light') {
      setIsDarkMode(false);
    } else if (preference === 'dark') {
      setIsDarkMode(true);
    } else { // 'system'
      setIsDarkMode(systemColorScheme === 'dark');
    }
  };


  // Function to change and save the preference
  const setThemePreference = async (preference) => {
    setThemePreferenceState(preference);
    await AsyncStorage.setItem('themePreference', preference);
    updateTheme(preference); // Update theme immediately
  };

  // Toggle function (might be less used if using preference setting)
  // Kept for potential direct toggle needs, but usually setThemePreference is better
  const toggleTheme = async () => {
    const newMode = !isDarkMode;
    const newPreference = newMode ? 'dark' : 'light'; // Explicitly set preference
    await setThemePreference(newPreference);
  };


  const value = {
    isDarkMode,
    toggleTheme, // Keep toggle if needed, but prefer setThemePreference
    themePreference,
    setThemePreference,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};