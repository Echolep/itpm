import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  Modal,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "react-native-vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { signInWithEmailAndPassword, onAuthStateChanged } from "firebase/auth";
import { ref, remove, set } from "firebase/database";
import { doc, getDoc } from "firebase/firestore";
import React from "react";
import { auth } from "./firebaseConfig"; // Adjust path as needed
import { db } from "./firebaseConfig"; // Firestore
import { realtimeDB } from "./firebaseConfig"; // Realtime Database
import 'expo-router/entry';

const faqData = [
  {
    question: "Q: What is SmartBot RVM?",
    answer: "A: SmartBot RVM is a reverse vending machine designed to encourage recycling by allowing users to deposit plastic bottles and earn rewards for their contributions.",
  },
  {
    question: "Q: How does the app help reduce plastic bottle waste?",
    answer: "A: Our app was created to help lessen plastic bottle waste by incentivizing users to recycle. Only plastic bottles are accepted in the system or prototype.",
  },
  {
    question: "Q: Who can use the app?",
    answer: "A: Only Batangas State University students are allowed to use the app. Users must sign up and log in to access the app interface.",
  },
  {
    question: "Q: How do I earn redeemable points?",
    answer: "A: Points are earned by recycling plastic bottles through the app's designated system. Users can redeem these points for various items.",
  },
  {
    question: "Q: Can I view my redemption history?",
    answer: "A: Yes, users can view their redemption history within the app interface, allowing them to track their rewards and transactions.",
  },
  {
    question: "Q: How does the QR code scanner work?",
    answer: "A: The app includes a QR code scanner that allows users to collect points by scanning codes associated with eligible plastic bottles or at recycling locations.",
  },
  {
    question: "Q: What items can I redeem with my points?",
    answer: "A: Users can redeem points for various items such as eco-friendly products, discounts at local stores, or exclusive merchandise.",
  },
  {
    question: "Q: How do I know how many points I need for an item?",
    answer: "A: The app displays the point requirements for each item in the rewards section, allowing you to see what you can redeem.",
  },
];

const FAQModal = ({ showFAQ, setShowFAQ }) => {
  const [expandedQuestion, setExpandedQuestion] = useState(null);
  const toggleAnswer = (index) => {
    setExpandedQuestion(expandedQuestion === index ? null : index);
  };
  return (
    <Modal
      visible={showFAQ}
      transparent
      animationType="fade"
      onRequestClose={() => setShowFAQ(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.faqContent}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => setShowFAQ(false)}
            accessibilityLabel="Close FAQ"
          >
            <Ionicons name="close" size={24} color="#0E7AFE" />
          </TouchableOpacity>
          <Text style={styles.faqTitle}>Frequently Asked Questions</Text>
          <Text style={styles.faqSubtitle}>
            Find quick answers to common questions about SmartBot RVM.
          </Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {faqData.map((item, index) => (
              <View key={index} style={styles.faqItemContainer}>
                <TouchableOpacity
                  onPress={() => toggleAnswer(index)}
                  style={[
                    styles.faqItem,
                    expandedQuestion === index && styles.faqItemActive,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Expand ${item.question}`}
                  activeOpacity={0.8}
                >
                  <Text style={styles.faqQuestion}>{item.question}</Text>
                  <Ionicons
                    name={expandedQuestion === index ? "chevron-up" : "chevron-down"}
                    size={20}
                    color="#0E7AFE"
                  />
                </TouchableOpacity>
                {expandedQuestion === index && (
                  <View style={styles.faqAnswer}>
                    <Text style={styles.faqAnswerText}>{item.answer}</Text>
                  </View>
                )}
                {index < faqData.length - 1 && <View style={styles.faqDivider} />}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const getFirebaseErrorMessage = (error) => {
  if (!error || !error.code) return "An unexpected error occurred.";
  switch (error.code) {
    case "auth/invalid-email":
      return "The email address is invalid.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/user-not-found":
      return "No account found with this email.";
    case "auth/wrong-password":
      return "Incorrect password. Please try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    default:
      return "Authentication failed. Please check your credentials.";
  }
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [showFAQ, setShowFAQ] = useState(false);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successUserName, setSuccessUserName] = useState("");

  const [loginError, setLoginError] = useState("");
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const errorAnim = useRef(new Animated.Value(0)).current;

  const router = useRouter();

  const showAnimatedError = (message) => {
    setLoginError(message);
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
          setLoginError("");
        });
      }, 2200);
    });
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        set(ref(realtimeDB, "/logged_in_uid"), user.uid);
      } else {
        remove(ref(realtimeDB, "/logged_in_uid"));
      }
    });

    const timeout = setTimeout(() => {
      setIsLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 3000);

    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, [auth, fadeAnim]);

  const handleLogin = async () => {
    if (!email || !password) {
      showAnimatedError("Email and password cannot be empty!");
      return;
    }
    try {
      setIsTransitioning(true);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      await AsyncStorage.setItem("userId", user.uid);

      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const accountType = userData.accountType;
        await AsyncStorage.setItem("accountType", accountType);

        setSuccessUserName(userData.name || "User");
        setShowSuccessModal(true);

        setTimeout(() => {
          setShowSuccessModal(false);
          setIsTransitioning(false);
          setEmail("");
          setPassword("");
          if (accountType === "admin") {
            router.push("/admin");
          } else {
            router.push("/Home");
          }
        }, 1200);
      } else {
        setIsTransitioning(false);
        showAnimatedError("User data not found.");
      }
    } catch (error) {
      setIsTransitioning(false);
      showAnimatedError(getFirebaseErrorMessage(error));
    }
  };

  if (isLoading) {
    return (
      <View style={styles.splashContainer}>
        <Image
          source={require("../assets/splash.png")}
          style={styles.splashLogo}
          resizeMode="contain"
        />
        <ActivityIndicator size="large" color="#0E7AFE" style={{ marginTop: 20 }} />
      </View>
    );
  }

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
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
          <Text style={styles.errorAlertText}>{loginError}</Text>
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
            <Text style={styles.successTitle}>Login Successful</Text>
            <Text style={styles.successMessage}>Welcome back, {successUserName}!</Text>
          </View>
        </View>
      </Modal>
      <FAQModal showFAQ={showFAQ} setShowFAQ={setShowFAQ} />

      <View style={styles.content}>
        <TouchableOpacity
          style={styles.faqButton}
          onPress={() => setShowFAQ(true)}
          accessibilityLabel="Open FAQ"
        >
          <Ionicons name="help-circle-outline" size={28} color="#0E7AFE" />
        </TouchableOpacity>

        <Image
          source={require("../assets/splash.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>SmartBot RVM</Text>
        <Text style={styles.subtitle}>Recycle & Earn Rewards</Text>

        <View style={styles.inputContainer}>
          <Ionicons name="mail-outline" size={22} color="#0E7AFE" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!isTransitioning}
          />
        </View>

        <View style={styles.inputContainer}>
          <Ionicons name="lock-closed-outline" size={22} color="#0E7AFE" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            editable={!isTransitioning}
          />
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeIcon}
            disabled={isTransitioning}
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={22}
              color="#0E7AFE"
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.loginButton}
          onPress={handleLogin}
          disabled={isTransitioning}
        >
          <Text style={styles.buttonText}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.signupButton}
          onPress={() => router.push("/Signup")}
          accessibilityLabel="Sign Up"
          disabled={isTransitioning}
        >
          <Text style={styles.signupText}>
            Don't have an account?{" "}
            <Text style={styles.signupLink}>Sign Up</Text>
          </Text>
        </TouchableOpacity>
      </View>

      {isTransitioning && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#0E7AFE" />
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  splashLogo: {
    width: 150,
    height: 150,
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  content: {
    alignItems: "center",
    width: "100%",
    paddingVertical: 40,
    position: "relative",
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 20,
    borderRadius: 20,
    backgroundColor: "#f5faff",
    shadowColor: "#0E7AFE",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.13,
    shadowRadius: 6,
    elevation: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#0E7AFE",
    marginBottom: 8,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 18,
    color: "#555",
    marginBottom: 28,
    textAlign: "center",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "90%",
    borderColor: "#CCCCCC",
    borderRadius: 25,
    borderWidth: 1,
    marginBottom: 18,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    shadowColor: "#0E7AFE",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 2,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 16,
    color: "#333",
    backgroundColor: "#FFFFFF",
  },
  eyeIcon: {
    padding: 8,
  },
  loginButton: {
    backgroundColor: "#0E7AFE",
    paddingVertical: 15,
    borderRadius: 25,
    alignItems: "center",
    width: "90%",
    justifyContent: "center",
    marginTop: 5,
    marginBottom: 10,
    shadowColor: "#0E7AFE",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  buttonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  signupButton: {
    marginTop: 18,
  },
  signupText: {
    color: "#444",
    fontSize: 16,
    textAlign: "center",
  },
  signupLink: {
    color: "#0E7AFE",
    fontWeight: "bold",
    textDecorationLine: "underline",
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
  faqButton: {
    position: "absolute",
    top: 0,
    right: 0,
    zIndex: 1000,
    padding: 10,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255,255,255,0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    borderRadius: 20,
  },
  faqItemContainer: {
    marginBottom: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  faqContent: {
    width: '92%',
    maxHeight: '82%',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 22,
    paddingTop: 38,
    borderWidth: 0,
    shadowColor: "#0E7AFE",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 6,
    position: 'relative',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 2,
    backgroundColor: '#f4f8fd',
    borderRadius: 20,
    padding: 4,
  },
  faqTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0E7AFE',
    textAlign: 'center',
    marginBottom: 2,
    letterSpacing: 0.2,
  },
  faqSubtitle: {
    fontSize: 15,
    color: '#444',
    textAlign: 'center',
    marginBottom: 16,
  },
  faqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f5faff',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 0,
  },
  faqItemActive: {
    backgroundColor: '#e6f1fb',
  },
  faqQuestion: {
    flex: 1,
    color: '#0E7AFE',
    fontWeight: '600',
    fontSize: 16,
  },
  faqAnswer: {
    backgroundColor: '#f9fbfd',
    borderLeftWidth: 3,
    borderLeftColor: '#0E7AFE',
    marginTop: 3,
    marginBottom: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  faqAnswerText: {
    color: '#333',
    fontSize: 15,
    lineHeight: 21,
  },
  faqDivider: {
    height: 1,
    backgroundColor: '#e3e8ee',
    marginVertical: 6,
    marginLeft: 2,
    marginRight: 2,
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
