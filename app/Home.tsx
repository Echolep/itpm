import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,
  Pressable,
  Dimensions,
  StatusBar,
  StatusBar as RNStatusBar,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { getFirestore, doc, onSnapshot } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import FIREBASE_APP from "./firebaseConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '../context/ThemeContext';

const { width } = Dimensions.get('window');
const STATUSBAR_HEIGHT = RNStatusBar.currentHeight || 0;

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
  },
  overlay: 'rgba(0, 0, 0, 0.05)',
  darkBackground: '#121212',
  darkSurface: '#1E1E1E',
  darkText: {
    primary: '#E0E0E0',
    secondary: '#B0B0B0',
  },
};

export default function Home() {
  const { isDarkMode } = useTheme();

  const currentColors = {
    background: isDarkMode ? COLORS.darkBackground : COLORS.background,
    surface: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    textPrimary: isDarkMode ? COLORS.darkText.primary : COLORS.text.primary,
    textSecondary: isDarkMode ? COLORS.darkText.secondary : COLORS.text.secondary,
    navbarBackground: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    navbarInactive: isDarkMode ? COLORS.darkText.secondary : COLORS.text.secondary,
    sectionBackground: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    actionButtonBackground: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    actionButtonText: isDarkMode ? COLORS.darkText.primary : COLORS.text.primary,
    tipCardBackground: isDarkMode ? COLORS.darkSurface : COLORS.background,
    eventCardBackground: isDarkMode ? COLORS.darkSurface : COLORS.background,
    shadowColor: isDarkMode ? '#FFF' : '#000',
    shadowOpacity: isDarkMode ? 0.15 : 0.1,
  };

  const [points, setPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const db = getFirestore(FIREBASE_APP);
  const auth = getAuth();

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    const userRef = doc(db, "users", user.uid);
    const unsubscribeUser = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data();
        const updatedPoints = userData.points || 0;
        setPoints(updatedPoints);
        AsyncStorage.setItem("userPoints", JSON.stringify(updatedPoints));
      }
      setLoading(false);
    });
    return () => {
      unsubscribeUser();
    };
  }, [auth]); 

  const tips = [
    {
      icon: "recycle",
      title: "Energy Saving",
      text: "Recycling one plastic bottle saves enough energy to power a light bulb for 3–4 hours."
    },
    {
      icon: "water",
      title: "Proper Recycling",
      text: "Always rinse out bottles before recycling to reduce contamination!"
    },
    {
      icon: "trash-alt",
      title: "No Glass, No Cans, No Trash ",
      text: "Do not include other materials like glass, cans, or trash — only plastic bottles are allowed. The system will reject anything else."
    },
    {
      icon: "shopping-bag",
      title: "Reduce Plastic",
      text: "Use reusable bags and containers to minimize plastic waste!"
    },
    {
      icon: "leaf",
      title: "Local Programs",
      text: "Stay informed about local recycling programs and contribute actively."
    }
  ];

  const usageInstructions = [ 
    {
      icon: "qrcode",
      title: "Scan QR Code",
      text: "Use the 'Scan QR' button to scan items and earn points."
    },
    {
      icon: "gift",
      title: "Redeem Rewards",
      text: "Accumulate points and redeem them for exciting rewards."
    },
    {
      icon: "info-circle",
      title: "Stay Informed",
      text: "Check the 'Home' section for the latest recycling tips and events."
    }
  ];

  const renderTip = (tip, index) => (
    <View key={index} style={[styles.tipCard, { backgroundColor: currentColors.tipCardBackground }]}>
      <View style={styles.tipIconContainer}>
        <FontAwesome5 name={tip.icon} size={20} color={COLORS.primary} />
      </View>
      <View style={styles.tipContent}>
        <Text style={[styles.tipTitle, { color: currentColors.textPrimary }]}>{tip.title}</Text>
        <Text style={[styles.tipText, { color: currentColors.textSecondary }]}>{tip.text}</Text>
      </View>
    </View>
  );

  const renderInstruction = (instruction, index) => (
    <View key={index} style={styles.instructionCard}>
      <View style={styles.instructionIconContainer}>
        <FontAwesome5 name={instruction.icon} size={20} color={COLORS.text.light} />
      </View>
      <View style={styles.instructionContent}>
        <Text style={styles.instructionTitle}>{instruction.title}</Text>
        <Text style={styles.instructionText}>{instruction.text}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentColors.background }]} edges={['right', 'left', 'bottom']}>
      <StatusBar
        backgroundColor={COLORS.gradient.start}
        barStyle="light-content"
        translucent={true}
      />
      <View style={styles.mainContent}>
        <ScrollView contentContainerStyle={styles.content}>
      
          <View style={styles.headerContainer}>
            <LinearGradient
              colors={[COLORS.gradient.start, COLORS.gradient.end]}
              style={styles.headerGradient}
            >
              <View style={styles.headerContent}>
                <View style={styles.headerPattern}>
                  <View style={[styles.patternCircle, { left: -width / 4 }]} />
                  <View style={[styles.patternCircle, { right: -width / 4 }]} />
                </View>
                <View style={styles.welcomeContainer}>
                  <Text style={styles.welcomePrefix}>Welcome to</Text>
                  <Text style={styles.welcomeText}>SmartBot RVM</Text>
                  <View style={styles.headerDivider} />
                  <Text style={styles.welcomeSubtext}>Your Recycling Partner</Text>
                </View>
                <View style={styles.headerStats}>
                  <View style={styles.statItem}>
                    <FontAwesome5 name="star" size={20} color={COLORS.text.light} />
                    <Text style={styles.statValue}>{points}</Text>
                    <Text style={styles.statLabel}>Points</Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </View>

          <View style={styles.quickActionsContainer}>
            <Pressable
              style={[
                styles.actionButton,
                {
                  backgroundColor: currentColors.actionButtonBackground,
                  shadowColor: currentColors.shadowColor,
                  shadowOpacity: currentColors.shadowOpacity
                }
              ]}
              onPress={() => router.replace("/scanner")}
            >
              <FontAwesome5 name="qrcode" size={24} color={COLORS.primary} />
              <Text style={[styles.actionButtonText, { color: currentColors.actionButtonText }]}>Scan QR</Text>
            </Pressable>
            <Pressable
              style={[
                styles.actionButton,
                {
                  backgroundColor: currentColors.actionButtonBackground,
                  shadowColor: currentColors.shadowColor,
                  shadowOpacity: currentColors.shadowOpacity
                }
              ]}
              onPress={() => router.replace("/redeem")}
            >
              <FontAwesome5 name="gift" size={24} color={COLORS.primary} />
              <Text style={[styles.actionButtonText, { color: currentColors.actionButtonText }]}>Redeem</Text>
            </Pressable>
            <Pressable
              style={[
                styles.actionButton,
                {
                  backgroundColor: currentColors.actionButtonBackground,
                  shadowColor: currentColors.shadowColor,
                  shadowOpacity: currentColors.shadowOpacity
                }
              ]}
              onPress={() => router.replace("/profile")}
            >
              <FontAwesome5 name="user" size={24} color={COLORS.primary} />
              <Text style={[styles.actionButtonText, { color: currentColors.actionButtonText }]}>Profile</Text>
            </Pressable>
          </View>

          <View style={[
            styles.section,
            {
              backgroundColor: currentColors.sectionBackground,
              shadowColor: currentColors.shadowColor,
              shadowOpacity: currentColors.shadowOpacity
            }
          ]}>
            <View style={styles.sectionHeader}>
              <FontAwesome5 name="lightbulb" size={24} color={COLORS.primary} />
              <Text style={[styles.sectionTitle, { color: currentColors.textPrimary }]}> Recycling Tips</Text>
            </View>
            {loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} />
            ) : (
        
              tips.map((tip, index) => renderTip(tip, index))
            )}
          </View>

          <View style={[
            styles.section,
            {
              backgroundColor: currentColors.sectionBackground,
              shadowColor: currentColors.shadowColor,
              shadowOpacity: currentColors.shadowOpacity
            }
          ]}>
            <View style={styles.sectionHeader}>
              <FontAwesome5 name="book" size={24} color={COLORS.primary} />
              <Text style={[styles.sectionTitle, { color: currentColors.textPrimary }]}>How to Use</Text>
            </View>
            {usageInstructions.map((instruction, index) =>
              renderInstruction(instruction, index)
            )}
          </View>

          <View style={[
            styles.section,
            {
              backgroundColor: currentColors.sectionBackground,
              shadowColor: currentColors.shadowColor,
              shadowOpacity: currentColors.shadowOpacity
            }
          ]}>
            <View style={styles.sectionHeader}>
              <FontAwesome5 name="calendar-alt" size={24} color={COLORS.primary} />
              <Text style={[styles.sectionTitle, { color: currentColors.textPrimary }]}>Upcoming Events</Text>
            </View>
            <View style={[styles.eventCard, { backgroundColor: currentColors.eventCardBackground }]}>
              <View style={styles.eventHeader}>
                <FontAwesome5 name="calendar-check" size={20} color={COLORS.primary} />
                <Text style={[styles.eventTitle, { color: currentColors.textPrimary }]}>Community Recycling Day</Text>
              </View>
              <Text style={styles.eventDate}>This Weekend</Text>
              <Text style={[styles.eventDescription, { color: currentColors.textSecondary }]}>
                Join us for a special community recycling event! Bring your recyclables
                and learn more about sustainable practices.
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={[
          styles.navbar,
          {
            backgroundColor: currentColors.navbarBackground,
            shadowColor: currentColors.shadowColor,
            shadowOpacity: currentColors.shadowOpacity
          }
        ]}>
          <Pressable style={styles.navButton} onPress={() => router.replace("/")}>
            <FontAwesome5 name="home" size={24} color={COLORS.primary} />
            <Text style={styles.navButtonTextActive}>Home</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/scanner")}>
            <FontAwesome5 name="qrcode" size={24} color={currentColors.navbarInactive} />
            <Text style={[styles.navButtonTextInactive, { color: currentColors.navbarInactive }]}>Scan QR</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/redeem")}>
            <FontAwesome5 name="gift" size={24} color={currentColors.navbarInactive} />
            <Text style={[styles.navButtonTextInactive, { color: currentColors.navbarInactive }]}>Redeem</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/profile")}>
            <FontAwesome5 name="user" size={24} color={currentColors.navbarInactive} />
            <Text style={[styles.navButtonTextInactive, { color: currentColors.navbarInactive }]}>Profile</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? STATUSBAR_HEIGHT : 0,
  },
  mainContent: {
    flex: 1,
  },
  content: { 
    flexGrow: 1,
    paddingBottom: 80,
  },
  headerContainer: {
    marginHorizontal: 0,
    marginBottom: 16,
    overflow: 'hidden',
  },
  headerGradient: {
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
  },
  headerContent: {
    padding: 20,
    paddingTop: 20,
    paddingBottom: 30,
  },
  headerPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.1,
  },
  patternCircle: {
    width: width,
    height: width,
    borderRadius: width / 2,
    backgroundColor: COLORS.text.light,
    position: 'absolute',
    top: -width / 2,
  },
  welcomeContainer: {
    alignItems: 'center',
    marginBottom: 20,
    zIndex: 1,
  },
  welcomePrefix: {
    fontSize: 16,
    color: COLORS.text.light,
    opacity: 0.9,
    marginBottom: 4,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.text.light,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  headerDivider: {
    width: 40,
    height: 3,
    backgroundColor: COLORS.text.light,
    borderRadius: 2,
    marginVertical: 12,
    opacity: 0.8,
  },
  welcomeSubtext: {
    fontSize: 14,
    color: COLORS.text.light,
    opacity: 0.9,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  headerStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 15,
    marginTop: 10,
    zIndex: 1,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text.light,
    marginVertical: 4,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.text.light,
    opacity: 0.9,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginHorizontal: 5,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  actionButtonText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
  },
  section: {
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 16,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  tipIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gradient.accent + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  tipText: {
    fontSize: 14,
    lineHeight: 20,
  },
  instructionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  instructionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  instructionContent: {
    flex: 1,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text.light,
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 14,
    color: COLORS.text.light,
    opacity: 0.9,
    lineHeight: 20,
  },
  eventCard: {
    borderRadius: 12,
    padding: 15,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
  },
  eventDate: {
    fontSize: 14,
    color: COLORS.primary,
    marginBottom: 8,
    fontWeight: '500',
  },
  eventDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: 65,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 8,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    elevation: 8,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 8,
  },
  navButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  navButtonTextActive: {
    fontSize: 12,
    color: COLORS.primary,
    marginTop: 4,
    fontWeight: '600',
  },
  navButtonTextInactive: {
    fontSize: 12,
    marginTop: 4,
  },
});