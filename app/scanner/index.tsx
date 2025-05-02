import { useEffect, useRef, useState } from "react";
import {
  StatusBar as RNStatusBar,
  StyleSheet,
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  BackHandler,
  Pressable,
  TextInput,
  Dimensions,
  StatusBar,
  Platform,
  Animated,
  Modal,
} from "react-native";
import { CameraView } from "expo-camera";
import { Stack, useRouter } from "expo-router";
import { Overlay } from "./Overlay";
import FIREBASE_APP from "../firebaseConfig";
import { ref, get, getDatabase, update } from "firebase/database";
import { getFirestore, doc, getDoc, updateDoc } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import { FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from "react-native-vector-icons/Ionicons";

const { width } = Dimensions.get('window');
const STATUSBAR_HEIGHT = RNStatusBar.currentHeight || 0;

const COLORS = {
  primary: '#2196F3',
  secondary: '#4CAF50',
  accent: '#FF4081',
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
  },
};

export default function QRScanner() {
  const [userPoints, setUserPoints] = useState(0);
  const [manualCode, setManualCode] = useState("");
  const [loading, setLoading] = useState(false);
  const qrLock = useRef(false);
  const db = getDatabase(FIREBASE_APP);
  const firestore = getFirestore(FIREBASE_APP);
  const router = useRouter();

  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const errorAnim = useRef(new Animated.Value(0)).current;

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const loadPointsFromStorage = async () => {
      try {
        const storedPoints = await AsyncStorage.getItem("userPoints");
        if (storedPoints !== null) {
          setUserPoints(JSON.parse(storedPoints));
        }
      } catch (error) {
        showAnimatedError("Error retrieving points from storage.");
      }
    };
    loadPointsFromStorage();
  }, []);

  const showAnimatedError = (message) => {
    setErrorMessage(message);
    setShowErrorAlert(true);
    errorAnim.setValue(0);
    Animated.timing(errorAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => {
        Animated.timing(errorAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }).start(() => {
          setShowErrorAlert(false);
          setErrorMessage("");
        });
      }, 2200);
    });
  };

  const showSuccess = (message) => {
    setSuccessMessage(message);
    setShowSuccessModal(true);
    setTimeout(() => setShowSuccessModal(false), 1200);
  };

  const handleManualCodeSubmit = async () => {
    if (manualCode.trim() === "") {
      showAnimatedError("Please enter a valid code.");
      return;
    }
    verifyAndUpdatePoints(manualCode);
  };

  const handleBackButton = () => {
    router.back();
    return true;
  };

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBackButton
    );
    return () => {
      backHandler.remove();
    };
  }, []);

  const verifyAndUpdatePoints = async (qrData) => {
    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem("userId");
      if (!userId) {
        showAnimatedError("User ID not found in storage.");
        setLoading(false);
        qrLock.current = false;
        return;
      }

      const userRef = doc(firestore, "users", userId);
      const userSnapshot = await getDoc(userRef);
      if (!userSnapshot.exists()) {
        showAnimatedError("User not found!");
        setLoading(false);
        qrLock.current = false;
        return;
      }

      const qrDataRef = ref(db, `qr_codes/${qrData}`);
      const snapshot = await get(qrDataRef);
      if (!snapshot.exists()) {
        showAnimatedError("Invalid QR code!");
        setLoading(false);
        qrLock.current = false;
        return;
      }

      const qrCodeData = snapshot.val();
      const { points, status } = qrCodeData;
      if (status !== "pending") {
        showAnimatedError("QR code already used or invalid.");
        setLoading(false);
        qrLock.current = false;
        return;
      }

      let currentPoints = userSnapshot.data().points || 0;
      currentPoints += points;

      await Promise.all([
        updateDoc(userRef, { points: currentPoints }),
        update(qrDataRef, { status: "processed" })
      ]);

      setUserPoints(currentPoints);
      await AsyncStorage.setItem("userPoints", JSON.stringify(currentPoints));
      showSuccess(`+${points} points added!`);
      qrLock.current = false;
    } catch (error) {
      console.error("Error verifying QR data:", error);
      showAnimatedError("An error occurred while verifying the QR code.");
      qrLock.current = false;
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['right', 'left', 'bottom']}>
      {showErrorAlert && (
        <Animated.View
          style={[
            styles.errorAlert,
            {
              opacity: errorAnim,
              transform: [
                {
                  translateY: errorAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-60, 0],
                  }),
                },
              ],
            },
          ]}
          pointerEvents="none"
        >
          <Ionicons name="alert-circle" size={22} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.errorAlertText}>{errorMessage}</Text>
        </Animated.View>
      )}

      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.successModal}>
            <Ionicons name="checkmark-circle" size={60} color="#0E7AFE" style={{ marginBottom: 12 }} />
            <Text style={styles.successTitle}>Success</Text>
            <Text style={styles.successMessage}>{successMessage}</Text>
          </View>
        </View>
      </Modal>

      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <StatusBar 
        backgroundColor={COLORS.gradient.start}
        barStyle="light-content"
        translucent={true}
      />
      <View style={styles.content}>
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
                <TouchableOpacity style={styles.backButton} onPress={handleBackButton}>
                  <FontAwesome5 name="arrow-left" size={20} color={COLORS.text.light} />
                </TouchableOpacity>
                <Text style={[styles.welcomeText, { fontSize: 22 }]}>QR Scanner</Text>
                <View style={styles.headerDivider} />
                <Text style={styles.welcomeSubtext}>Scan to earn points</Text>
              </View>
              <View style={styles.headerStats}>
                <View style={styles.statItem}>
                  <FontAwesome5 name="star" size={20} color={COLORS.text.light} />
                  <Text style={styles.statValue}>{userPoints}</Text>
                  <Text style={styles.statLabel}>Points</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.cameraContainer}>
          <View style={styles.cameraWrapper}>
            <CameraView
              style={styles.camera}
              onBarcodeScanned={({ data }) => {
                if (data && !qrLock.current) {
                  qrLock.current = true;
                  verifyAndUpdatePoints(data);
                }
              }}
            />
            <View style={styles.overlayContainer}>
              <Overlay />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <FontAwesome5 name="keyboard" size={24} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Manual Entry</Text>
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Enter Manual Code"
              value={manualCode}
              onChangeText={setManualCode}
              placeholderTextColor={COLORS.text.secondary}
              keyboardType="default"
            />
            <Pressable 
              style={[
                styles.submitButton,
                loading && styles.submitButtonDisabled
              ]} 
              onPress={handleManualCodeSubmit}
              disabled={loading}
            >
              <Text style={styles.submitButtonText}>
                {loading ? "Processing..." : "Submit Code"}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.navbar}>
          <Pressable style={styles.navButton} onPress={() => router.replace("/Home")}>
            <FontAwesome5 name="home" size={24} color={COLORS.text.secondary} />
            <Text style={styles.navButtonTextInactive}>Home</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/scanner")}>
            <FontAwesome5 name="qrcode" size={24} color={COLORS.primary} />
            <Text style={styles.navButtonTextActive}>Scan QR</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/redeem")}>
            <FontAwesome5 name="gift" size={24} color={COLORS.text.secondary} />
            <Text style={styles.navButtonTextInactive}>Redeem</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/profile")}>
            <FontAwesome5 name="user" size={24} color={COLORS.text.secondary} />
            <Text style={styles.navButtonTextInactive}>Profile</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: Platform.OS === 'android' ? STATUSBAR_HEIGHT : 0,
  },
  content: {
    flex: 1,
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
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: 0,
    padding: 8,
    zIndex: 1,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.text.light,
    textAlign: 'center',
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
  cameraContainer: {
    flex: 1,
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'black',
  },
  cameraWrapper: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    margin: 20,
    marginBottom: 100,
    elevation: 2,
    shadowColor: COLORS.text.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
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
    color: COLORS.text.primary,
    marginLeft: 12,
  },
  inputContainer: {
    width: '100%',
  },
  input: {
    backgroundColor: COLORS.background,
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    marginBottom: 10,
    color: COLORS.text.primary,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: COLORS.text.light,
    fontSize: 16,
    fontWeight: '600',
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: 65,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 8,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    elevation: 8,
    shadowColor: COLORS.text.primary,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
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
    color: COLORS.text.secondary,
    marginTop: 4,
  },
  errorAlert: {
    position: "absolute",
    top: 38,
    left: 16,
    right: 16,
    zIndex: 100,
    backgroundColor: "#E53935",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#E53935",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
  errorAlertText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successModal: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 32,
    alignItems: "center",
    shadowColor: "#0E7AFE",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 8,
    minWidth: 260,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0E7AFE",
    textAlign: "center",
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  successMessage: {
    fontSize: 16,
    color: "#444",
    textAlign: "center",
    marginBottom: 0,
  },
});
