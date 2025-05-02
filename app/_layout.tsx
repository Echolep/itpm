import { Stack } from "expo-router";
import React from "react";
import { SafeAreaView, StyleSheet, StatusBar, Platform } from "react-native";
import { ThemeProvider, useTheme } from "../context/ThemeContext";

function ThemedLayoutWrapper({ children }: { children: React.ReactNode }) {
  const { isDarkMode } = useTheme();

  const currentBackgroundColor = isDarkMode ? '#121212' : '#F5F7FA';
  const currentStatusBarStyle = isDarkMode ? 'light-content' : 'dark-content';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentBackgroundColor }]}>
      <StatusBar
        barStyle={currentStatusBarStyle}
        backgroundColor={currentBackgroundColor}
      />
      {children}
    </SafeAreaView>
  );
}

export default function Layout() {
  return (
    <ThemeProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'none',
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            contentStyle: { backgroundColor: '#F5F7FA' },
          }}
        />
        <Stack.Screen name="Home" />
        <Stack.Screen name="scanner/index" />
        <Stack.Screen name="redeem/index" />
        <Stack.Screen name="redeem/redeem_history" />
        <Stack.Screen name="profile" />
      </Stack>
    </ThemeProvider>
  );
}
