import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Modal,
} from "react-native";
import { useNavigation } from "expo-router";
import Ionicons from "react-native-vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "./firebaseConfig";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const getFirebaseErrorMessage = (error) => {
  if (!error || !error.code) return "An unexpected error occurred.";
  switch (error.code) {
    case "auth/invalid-email":
      return "The email address is invalid.";
    case "auth/email-already-in-use":
      return "This email is already registered.";
    case "auth/weak-password":
      return "Password is too weak.";
    case "auth/network-request-failed":
      return "Network error. Please check your connection.";
    case "auth/internal-error":
      return "Internal server error. Please try again.";
    default:
      return error.message
        ? error.message.replace(/^Firebase: | \(auth.*\)\.?$/gi, "")
        : "An error occurred. Please try again.";
  }
};

const passwordRequirements = [
  { label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { label: "One uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
  { label: "One lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { label: "One number", test: (pw) => /\d/.test(pw) },
];

export default function SignUp() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConf, setPasswordConf] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConf, setShowPasswordConf] = useState(false);

  const [signupError, setSignupError] = useState("");
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const errorAnim = useRef(new Animated.Value(0)).current;

  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation();
  const db = getFirestore();

  const requiredDomain = "@g.batstate-u.edu.ph";
  const passwordValid = passwordRequirements.every((r) => r.test(password));
  const passwordsMatch = password === passwordConf && password.length > 0;
  const emailValid = email.endsWith(requiredDomain);

  const showAnimatedError = (message) => {
    setSignupError(message);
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
          setSignupError("");
        });
      }, 2200);
    });
  };

  const handleSignUp = async () => {
    if (!email || !password || !passwordConf) {
      showAnimatedError("All fields are required.");
      return;
    }
    if (!emailValid) {
      showAnimatedError(`Email must end with ${requiredDomain}`);
      return;
    }
    if (!passwordValid) {
      showAnimatedError("Password does not meet requirements.");
      return;
    }
    if (!passwordsMatch) {
      showAnimatedError("Passwords do not match.");
      return;
    }

    try {
      setIsLoading(true);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      await setDoc(doc(db, "users", user.uid), {
        email: user.email,
        uid: user.uid,
        accountType: "user",
        points: 0,
      });
      
      await AsyncStorage.setItem("userId", user.uid);

      setEmail("");
      setPassword("");
      setPasswordConf("");
      setShowSuccessModal(true);

      setTimeout(() => {
        setShowSuccessModal(false);
        setIsLoading(false);
        navigation.navigate("Home");
      }, 1200);
    } catch (error) {
      setIsLoading(false);
      showAnimatedError(getFirebaseErrorMessage(error));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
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
          <Text style={styles.errorAlertText}>{signupError}</Text>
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
            <Text style={styles.successTitle}>Sign Up Successful</Text>
            <Text style={styles.successMessage}>Welcome to SmartBot RVM!</Text>
          </View>
        </View>
      </Modal>

      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join us and start earning!</Text>

          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={22} color="#0E7AFE" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isLoading}
            />
          </View>
          {email && !emailValid && (
            <Text style={styles.validationText}>
              Email must end with {requiredDomain}
            </Text>
          )}

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={22} color="#0E7AFE" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              editable={!isLoading}
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeIcon}
              disabled={isLoading}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={22}
                color="#0E7AFE"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.requirementsBox}>
            {passwordRequirements.map((req, idx) => (
              <View key={idx} style={styles.requirementItem}>
                <Ionicons
                  name={req.test(password) ? "checkmark-circle" : "ellipse-outline"}
                  size={16}
                  color={req.test(password) ? "#0E7AFE" : "#ccc"}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.requirementText}>{req.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={22} color="#0E7AFE" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              value={passwordConf}
              onChangeText={setPasswordConf}
              secureTextEntry={!showPasswordConf}
              editable={!isLoading}
            />
            <TouchableOpacity
              onPress={() => setShowPasswordConf(!showPasswordConf)}
              style={styles.eyeIcon}
              disabled={isLoading}
            >
              <Ionicons
                name={showPasswordConf ? "eye-off-outline" : "eye-outline"}
                size={22}
                color="#0E7AFE"
              />
            </TouchableOpacity>
          </View>
          {passwordConf.length > 0 && !passwordsMatch && (
            <Text style={styles.validationText}>Passwords do not match.</Text>
          )}

          <TouchableOpacity
            style={styles.signupButton}
            onPress={handleSignUp}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>Sign Up</Text>
          </TouchableOpacity>

          {isLoading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#0E7AFE" />
            </View>
          )}

          <TouchableOpacity
            style={styles.switchButton}
            onPress={() => navigation.replace("index")}
            disabled={isLoading}
          >
            <Text style={styles.switchText}>
              Already have an account? <Text style={styles.switchLink}>Log In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF", paddingHorizontal: 20, justifyContent: "center" },
  content: { alignItems: "center", width: "100%", paddingVertical: 40 },
  title: { fontSize: 32, fontWeight: "bold", color: "#0E7AFE", marginBottom: 8, letterSpacing: 1 },
  subtitle: { fontSize: 18, color: "#555", marginBottom: 28, textAlign: "center" },
  inputContainer: {
    flexDirection: "row", alignItems: "center", width: "90%",
    borderColor: "#CCCCCC", borderRadius: 25, borderWidth: 1, marginBottom: 16,
    backgroundColor: "#FFFFFF", paddingHorizontal: 10,
    shadowColor: "#0E7AFE", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 2, elevation: 2,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 13, fontSize: 16, color: "#333", backgroundColor: "#FFFFFF" },
  eyeIcon: { padding: 8 },
  requirementsBox: {
    width: "90%", backgroundColor: "#f5faff", borderRadius: 8, padding: 10, marginBottom: 14,
    borderWidth: 1, borderColor: "#e3e8ee",
  },
  requirementItem: { flexDirection: "row", alignItems: "center", marginBottom: 2 },
  requirementText: { fontSize: 14, color: "#888" },
  validationText: { color: "#d9534f", fontSize: 14, width: "90%", marginBottom: 8, marginTop: -10 },
  signupButton: {
    backgroundColor: "#0E7AFE", paddingVertical: 15, borderRadius: 25, alignItems: "center",
    width: "90%", justifyContent: "center", marginTop: 8, marginBottom: 10,
    shadowColor: "#0E7AFE", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15,
    shadowRadius: 5, elevation: 3,
  },
  buttonText: { color: "white", fontSize: 18, fontWeight: "bold", letterSpacing: 1 },
  loadingOverlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(255,255,255,0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  switchButton: { marginTop: 18 },
  switchText: { color: "#444", fontSize: 16, textAlign: "center" },
  switchLink: { color: "#0E7AFE", fontWeight: "bold", textDecorationLine: "underline" },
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
