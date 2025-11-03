import { Stack } from "expo-router";
import React, { useEffect } from "react";
import { View, StyleSheet, StatusBar } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { ThemeProvider, useTheme } from "../context/ThemeContext";

// Prevent auto-hiding
SplashScreen.preventAutoHideAsync();

function ThemedLayoutWrapper({ children }: { children: React.ReactNode }) {
  const { isDarkMode } = useTheme();

  const currentBackgroundColor = isDarkMode ? '#121212' : '#F5F7FA';
  const currentStatusBarStyle = isDarkMode ? 'light-content' : 'dark-content';

  return (
    <View style={[styles.container, { backgroundColor: currentBackgroundColor }]}>
      <StatusBar
        barStyle={currentStatusBarStyle}
        backgroundColor={currentBackgroundColor}
      />
      {children}
    </View>
  );
}

export default function Layout() {
  useEffect(() => {
    const hideSplash = async () => {
      await new Promise(resolve => setTimeout(resolve, 500));
      await SplashScreen.hideAsync();
    };
    hideSplash();
  }, []);

  return (
    <ThemeProvider>
      <ThemedLayoutWrapper>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: "none",
            contentStyle: { backgroundColor: "transparent" }, // use wrapper's background
          }}
        />
      </ThemedLayoutWrapper>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
