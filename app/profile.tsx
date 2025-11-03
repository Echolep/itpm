import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  StatusBar as RNStatusBar,
  StatusBar,
  Dimensions,
  ScrollView,
  Switch,
  Platform,
  Animated,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { getAuth, updateProfile, updatePassword, deleteUser, signOut, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { getFirestore, doc, deleteDoc } from 'firebase/firestore';
import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import Ionicons from "react-native-vector-icons/Ionicons";

const { width } = Dimensions.get('window');
const STATUSBAR_HEIGHT = Platform.OS === 'android' ? RNStatusBar.currentHeight || 0 : 0;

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

const passwordRequirements = [
  { label: "At least 8 characters", test: (pw: string) => pw.length >= 8 },
  { label: "One uppercase letter", test: (pw: string) => /[A-Z]/.test(pw) },
  { label: "One lowercase letter", test: (pw: string) => /[a-z]/.test(pw) },
  { label: "One number", test: (pw: string) => /\d/.test(pw) },
];

export default function Profile() {
  const auth = getAuth();
  const user = auth.currentUser;
  const router = useRouter();

  const { isDarkMode, themePreference, setThemePreference } = useTheme();

  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const errorAnim = useRef(new Animated.Value(0)).current;

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmType, setConfirmType] = useState<'delete' | 'logout' | null>(null);

  const currentColors = {
    background: isDarkMode ? COLORS.darkBackground : COLORS.background,
    surface: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    textPrimary: isDarkMode ? COLORS.darkText.primary : COLORS.text.primary,
    textSecondary: isDarkMode ? COLORS.darkText.secondary : COLORS.text.secondary,
    inputBackground: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    inputBorder: isDarkMode ? COLORS.darkText.secondary : '#CCCCCC',
    placeholderText: isDarkMode ? COLORS.darkText.secondary : COLORS.text.secondary,
    navbarBackground: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    navbarInactive: isDarkMode ? COLORS.darkText.secondary : COLORS.text.secondary,
    sectionBackground: isDarkMode ? COLORS.darkSurface : COLORS.surface,
    menuItemBorder: isDarkMode ? COLORS.darkText.secondary + '50' : COLORS.overlay,
    icon: isDarkMode ? COLORS.darkText.primary : COLORS.text.primary,
  };

  const showAnimatedError = (message: string) => {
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
          setErrorMessage('');
        });
      }, 2200);
    });
  };

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setShowSuccessModal(true);
    setTimeout(() => setShowSuccessModal(false), 1200);
  };

  const handleUpdateProfile = async () => {
    if (!user) return;

    if ((newPassword || confirmPassword) && newPassword !== confirmPassword) {
      showAnimatedError('New password and confirmation do not match.');
      return;
    }

    if (newPassword) {
      const isValidPassword = passwordRequirements.every(req => req.test(newPassword));
      if (!isValidPassword) {
        showAnimatedError('New password does not meet the requirements.');
        return;
      }
    }
    
    try {
      const updates = [];
      let passwordChanged = false;

      if (name !== user.displayName) {
        updates.push(updateProfile(user, { displayName: name }));
      }

      if (currentPassword && newPassword) {
        const credential = EmailAuthProvider.credential(user.email || '', currentPassword);
        await reauthenticateWithCredential(user, credential);
        updates.push(updatePassword(user, newPassword));
        passwordChanged = true;
      } else if (currentPassword || newPassword) {
        showAnimatedError('Please enter both current and new password to change your password.');
        return;
      }

      if (updates.length > 0) {
        await Promise.all(updates);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        showSuccess(passwordChanged ? 'Password updated.' : 'Your name has been updated successfully.');
      } else {
        showAnimatedError('No changes were made to your profile.');
      }
    } catch (error: any) {
      let errorMessage = 'Failed to update profile.';
      if (error.code === 'auth/wrong-password') {
        errorMessage = 'Current password is incorrect.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'New password is too weak.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many attempts. Please try again later.';
      } else if (error.message) {
        errorMessage += ` ${error.message}`;
      }
      showAnimatedError(errorMessage);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    const db = getFirestore();

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await deleteDoc(userDocRef);

      await deleteUser(user);
      setShowConfirmModal(false);
      showSuccess('Your account has been deleted successfully.');
      setTimeout(() => router.replace('/'), 1400);
    } catch (error: any) {
      let errorMessage = 'Failed to delete account.';
      if (error.code === 'auth/requires-recent-login') {
        errorMessage += ' Please log out and log back in to perform this action.';
      } else if (error.message) {
        errorMessage += ` ${error.message}`;
      }
      showAnimatedError(errorMessage);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setShowConfirmModal(false);
      router.replace('/');
    } catch (error) {
      showAnimatedError('Failed to sign out.');
    }
  };

  const handleSwitchToggle = () => {
    const newPreference = isDarkMode ? 'light' : 'dark';
    setThemePreference(newPreference);
  };

  const openConfirmModal = (type: 'delete' | 'logout') => {
    setConfirmType(type);
    setShowConfirmModal(true);
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: currentColors.background,
      paddingTop: Platform.OS === 'android' ? STATUSBAR_HEIGHT : 0,
    },
    formContainer: {
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    label: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 8,
      color: currentColors.textPrimary,
      marginLeft: 5,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      width: '100%',
      borderColor: currentColors.inputBorder,
      borderRadius: 25,
      borderWidth: 1,
      marginBottom: 16,
      backgroundColor: currentColors.inputBackground,
      paddingHorizontal: 10,
      shadowColor: COLORS.primary,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: isDarkMode ? 0.1 : 0.06,
      shadowRadius: 2,
      elevation: 2,
    },
    input: {
      flex: 1,
      paddingVertical: 13,
      fontSize: 16,
      color: currentColors.textPrimary,
      backgroundColor: 'transparent',
    },
    inputIcon: {
      marginRight: 8,
    },
    eyeIcon: {
      padding: 8,
    },
    button: {
      backgroundColor: COLORS.primary,
      paddingVertical: 15,
      borderRadius: 25,
      alignItems: 'center',
      marginTop: 10,
      marginBottom: 30,
      width: '100%',
      shadowColor: COLORS.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 5,
      elevation: 3,
    },
    accountSettingsContainer: {
      backgroundColor: currentColors.sectionBackground,
      borderRadius: 20,
      padding: 20,
      marginHorizontal: 20,
      marginBottom: 16,
      elevation: 2,
      shadowColor: COLORS.text.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDarkMode ? 0.15 : 0.1,
      shadowRadius: 4,
    },
    menuTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 16,
      color: currentColors.textPrimary,
    },
    menuItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: currentColors.menuItemBorder,
    },
    lastMenuItem: {
      borderBottomWidth: 0,
    },
    menuText: {
      fontSize: 16,
      color: currentColors.textPrimary,
      flex: 1,
      marginRight: 10,
    },
    menuTextDestructive: {
      fontSize: 16,
      color: COLORS.error,
      flex: 1,
      marginRight: 10,
    },
    navbar: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
      height: 65,
      backgroundColor: currentColors.navbarBackground,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingVertical: 8,
      elevation: 8,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: isDarkMode ? 0.15 : 0.1,
      shadowRadius: 8,
    },
    navButtonTextActive: {
      fontSize: 12,
      color: COLORS.primary,
      marginTop: 4,
      fontWeight: '600',
    },
    navButtonTextInactive: {
      fontSize: 12,
      color: currentColors.navbarInactive,
      marginTop: 4,
    },
    contentContainer: {
      flexGrow: 1,
      paddingBottom: 80,
    },
    headerGradient: {
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
      overflow: 'hidden',
    },
    headerContent: {
      padding: 20,
      paddingTop: 20,
      paddingBottom: 15,
      backgroundColor: 'transparent',
    },
    welcomeText: {
      fontSize: 22,
      fontWeight: 'bold',
      color: COLORS.text.light,
      textAlign: 'center',
    },
    welcomeSubtext: {
      fontSize: 14,
      color: COLORS.text.light,
      opacity: 0.9,
      letterSpacing: 1,
      textTransform: 'uppercase',
    },
    headerDivider: {
      width: 40,
      height: 3,
      backgroundColor: COLORS.text.light,
      borderRadius: 2,
      marginVertical: 10,
      opacity: 0.8,
    },
    requirementsBox: {
      width: '100%',
      backgroundColor: isDarkMode ? '#2A2A2A' : '#f5faff',
      borderRadius: 8,
      padding: 10,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: isDarkMode ? '#3A3A3A' : '#e3e8ee',
    },
    requirementItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 2,
    },
    requirementText: {
      fontSize: 14,
      color: isDarkMode ? '#B0B0B0' : '#888',
    },
    validationText: {
      color: COLORS.error,
      fontSize: 14,
      width: '100%',
      marginBottom: 8,
      marginTop: -10,
    },
  });

  return (
    <SafeAreaView style={dynamicStyles.container} edges={['right', 'left', 'bottom']}>
      {showErrorAlert && (
        <Animated.View
          style={[
            errorAlertStyles.errorAlert,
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
          <Text style={errorAlertStyles.errorAlertText}>{errorMessage}</Text>
        </Animated.View>
      )}

      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={modalStyles.modalOverlay}>
          <View style={modalStyles.successModal}>
            <Ionicons name="checkmark-circle" size={60} color="#0E7AFE" style={{ marginBottom: 12 }} />
            <Text style={modalStyles.successTitle}>Success</Text>
            <Text style={modalStyles.successMessage}>{successMessage}</Text>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={modalStyles.modalOverlay}>
          <View style={modalStyles.confirmModal}>
            <Text style={modalStyles.confirmTitle}>
              {confirmType === 'delete' ? 'Delete Account' : 'Logout'}
            </Text>
            <Text style={modalStyles.confirmMessage}>
              {confirmType === 'delete'
                ? 'Are you sure you want to delete your account? This action cannot be undone.'
                : 'Are you sure you want to logout?'}
            </Text>
            <View style={modalStyles.confirmButtons}>
              <TouchableOpacity
                style={[modalStyles.confirmButton, { backgroundColor: "#e3e8ee", marginRight: 10 }]}
                onPress={() => setShowConfirmModal(false)}
              >
                <Text style={[modalStyles.confirmButtonText, { color: "#0E7AFE" }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  modalStyles.confirmButton,
                  { backgroundColor: confirmType === 'delete' ? COLORS.error : "#0E7AFE" },
                ]}
                onPress={confirmType === 'delete' ? handleDeleteAccount : handleSignOut}
              >
                <Text style={[modalStyles.confirmButtonText, { color: "#fff" }]}>
                  {confirmType === 'delete' ? 'Delete' : 'Logout'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar
        backgroundColor={COLORS.gradient.start}
        barStyle={isDarkMode ? 'light-content' : 'light-content'}
        translucent={true}
      />
      <View style={styles.mainContent}>
        <View style={styles.headerContainer}>
          <LinearGradient
            colors={[COLORS.gradient.start, COLORS.gradient.end]}
            style={dynamicStyles.headerGradient}
          >
            <View style={dynamicStyles.headerContent}>
              <View style={styles.welcomeContainer}>
                <Pressable style={styles.backButton} onPress={() => router.back()}>
                  <FontAwesome5
                    name="arrow-left"
                    size={20}
                    color={COLORS.text.light}
                  />
                </Pressable>
                <Text style={dynamicStyles.welcomeText}>Profile & Settings</Text>
                <View style={styles.subContent}>
                  <View style={dynamicStyles.headerDivider} />
                  <Text style={dynamicStyles.welcomeSubtext}>Manage Your Account</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>
        <ScrollView contentContainerStyle={dynamicStyles.contentContainer}>
          <View style={dynamicStyles.formContainer}>
            <Text style={dynamicStyles.label}>Name</Text>
            <View style={dynamicStyles.inputContainer}>
              <Ionicons name="person-outline" size={22} color="#0E7AFE" style={dynamicStyles.inputIcon} />
              <TextInput
                style={dynamicStyles.input}
                value={name}
                onChangeText={setName}
                placeholder="Enter your display name"
                placeholderTextColor={currentColors.placeholderText}
                autoCapitalize="words"
                textContentType="name"
              />
            </View>
            <Text style={dynamicStyles.label}>Email Address</Text>
            <View style={[dynamicStyles.inputContainer, { opacity: 0.7 }]}>
              <Ionicons name="mail-outline" size={22} color="#0E7AFE" style={dynamicStyles.inputIcon} />
              <TextInput
                style={dynamicStyles.input}
                value={email}
                editable={false}
                placeholderTextColor={currentColors.placeholderText}
                keyboardType="email-address"
                textContentType="emailAddress"
              />
            </View>
            <Text style={dynamicStyles.label}>Current Password</Text>
            <View style={dynamicStyles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={22} color="#0E7AFE" style={dynamicStyles.inputIcon} />
              <TextInput
                style={dynamicStyles.input}
                secureTextEntry={!showCurrentPassword}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Enter current password"
                placeholderTextColor={currentColors.placeholderText}
                textContentType="password"
              />
              <TouchableOpacity
                onPress={() => setShowCurrentPassword(v => !v)}
                style={dynamicStyles.eyeIcon}
              >
                <Ionicons
                  name={showCurrentPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color="#0E7AFE"
                />
              </TouchableOpacity>
            </View>
            <Text style={dynamicStyles.label}>New Password</Text>
            <View style={dynamicStyles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={22} color="#0E7AFE" style={dynamicStyles.inputIcon} />
              <TextInput
                style={dynamicStyles.input}
                secureTextEntry={!showNewPassword}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Enter new password to change"
                placeholderTextColor={currentColors.placeholderText}
                textContentType="newPassword"
              />
              <TouchableOpacity
                onPress={() => setShowNewPassword(v => !v)}
                style={dynamicStyles.eyeIcon}
              >
                <Ionicons
                  name={showNewPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color="#0E7AFE"
                />
              </TouchableOpacity>
            </View>
            <Text style={dynamicStyles.label}>Confirm New Password</Text>
            <View style={dynamicStyles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={22} color="#0E7AFE" style={dynamicStyles.inputIcon} />
              <TextInput
                style={dynamicStyles.input}
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm new password"
                placeholderTextColor={currentColors.placeholderText}
                textContentType="newPassword"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(v => !v)}
                style={dynamicStyles.eyeIcon}
              >
                <Ionicons
                  name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color="#0E7AFE"
                />
              </TouchableOpacity>
            </View>
            {confirmPassword.length > 0 && newPassword !== confirmPassword && (
              <Text style={dynamicStyles.validationText}>Passwords do not match.</Text>
            )}
            <View style={dynamicStyles.requirementsBox}>
              {passwordRequirements.map((req, index) => (
                <View key={index} style={dynamicStyles.requirementItem}>
                  <Ionicons
                    name={req.test(newPassword) ? "checkmark-circle" : "ellipse-outline"}
                    size={16}
                    color={req.test(newPassword) ? "#0E7AFE" : "#ccc"}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={dynamicStyles.requirementText}>{req.label}</Text>
                </View>
              ))}
            </View>

            <Pressable
              style={({ pressed }) => [dynamicStyles.button, pressed && styles.buttonPressed]}
              onPress={handleUpdateProfile}
            >
              <Text style={styles.buttonText}>Update</Text>
            </Pressable>
          </View>

          <View style={dynamicStyles.accountSettingsContainer}>
            <Text style={dynamicStyles.menuTitle}>Preferences & Actions</Text>
            <View style={dynamicStyles.menuItem}>
              <Text style={dynamicStyles.menuText}>Dark Mode</Text>
              <Switch
                trackColor={{ false: '#767577', true: COLORS.gradient.accent }}
                thumbColor={isDarkMode ? COLORS.primary : '#f4f3f4'}
                ios_backgroundColor="#3e3e3e"
                onValueChange={handleSwitchToggle}
                value={isDarkMode}
              />
            </View>
            <Pressable
              style={({ pressed }) => [
                dynamicStyles.menuItem,
                pressed && styles.menuItemPressed,
              ]}
              onPress={() => openConfirmModal('logout')}
            >
              <Text style={dynamicStyles.menuText}>Logout</Text>
              <FontAwesome5
                name="sign-out-alt"
                size={20}
                color={currentColors.textSecondary}
              />
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                dynamicStyles.menuItem,
                dynamicStyles.lastMenuItem,
                pressed && styles.menuItemPressed,
              ]}
              onPress={() => openConfirmModal('delete')}
            >
              <Text style={dynamicStyles.menuTextDestructive}>Delete Account</Text>
              <FontAwesome5 name="trash-alt" size={20} color={COLORS.error} />
            </Pressable>
          </View>
        </ScrollView>

        <View style={dynamicStyles.navbar}>
          <Pressable style={styles.navButton} onPress={() => router.replace('/Home')}>
            <FontAwesome5 name="home" size={24} color={currentColors.navbarInactive} />
            <Text style={dynamicStyles.navButtonTextInactive}>Home</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace('/scanner')}>
            <FontAwesome5 name="qrcode" size={24} color={currentColors.navbarInactive} />
            <Text style={dynamicStyles.navButtonTextInactive}>Scan QR</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace('/redeem')}>
            <FontAwesome5 name="gift" size={24} color={currentColors.navbarInactive} />
            <Text style={dynamicStyles.navButtonTextInactive}>Redeem</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace('/profile')}>
            <FontAwesome5 name="user" size={24} color={COLORS.primary} />
            <Text style={dynamicStyles.navButtonTextActive}>Profile</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const errorAlertStyles = StyleSheet.create({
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
});

const modalStyles = StyleSheet.create({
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
  confirmModal: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 28,
    alignItems: "center",
    shadowColor: "#0E7AFE",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 8,
    minWidth: 260,
    maxWidth: 320,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0E7AFE",
    textAlign: "center",
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  confirmMessage: {
    fontSize: 16,
    color: "#444",
    textAlign: "center",
    marginBottom: 0,
  },
  confirmButtons: {
    flexDirection: "row",
    marginTop: 28,
  },
  confirmButton: {
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: "center",
    marginHorizontal: 2,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 0.2,
  },
});

const styles = StyleSheet.create({
  mainContent: {
    flex: 1,
  },
  headerContainer: {
    marginHorizontal: 0,
    marginBottom: 10,
    overflow: 'hidden',
  },
  welcomeContainer: {
    alignItems: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: 0,
    padding: 8,
    zIndex: 1,
  },
  subContent: {
    alignItems: 'center',
    width: '80%',
  },
  inputDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: COLORS.text.light,
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  menuItemPressed: {
    backgroundColor: COLORS.overlay,
  },
  navButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
});