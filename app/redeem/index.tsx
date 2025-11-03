import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Image,
  Dimensions,
  StatusBar,
  Animated,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  BackHandler,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, Stack, useRouter } from "expo-router";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import FIREBASE_APP from "../firebaseConfig";
import { getDatabase, ref, get, update, push, set } from "firebase/database";
import { FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from "react-native-vector-icons/Ionicons";
import { SafeAreaView } from 'react-native-safe-area-context';
import ConfirmDialog from '../components/ConfirmDialog';
import useConfirmDialog from '../hooks/useConfirmDialog';

const { width } = Dimensions.get('window');

const COLORS = {
  primary: '#2196F3',
  secondary: '#4CAF50',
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

interface RedeemItem {
  id: string;
  name: string;
  points: number;
  quantity: number;
  image: string;
}

export default function RedeemScreen() {
  const [userPoints, setUserPoints] = useState<number>(0);
  const [items, setItems] = useState<RedeemItem[]>([]);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const db = getFirestore(FIREBASE_APP);
  const db2 = getDatabase(FIREBASE_APP);
  const auth = getAuth();
  const user = auth.currentUser;
  const router = useRouter();

  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const errorAnim = useRef(new Animated.Value(0)).current;

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const {
    isVisible: showConfirmModal,
    action: confirmAction,
    handleConfirm,
    handleCancel,
    showDialog,
  } = useConfirmDialog();

  const [showLoadingModal, setShowLoadingModal] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchUserPoints();
    fetchItems();
  }, [user]);

  const fetchUserPoints = async () => {
    try {
      const storedPoints = await AsyncStorage.getItem("userPoints");
      if (storedPoints !== null) {
        setUserPoints(JSON.parse(storedPoints));
      }
    } catch (error) {
      console.error("Error retrieving points from AsyncStorage:", error);
    }
  };

  const fetchItems = async () => {
    setRefreshing(true);
    try {
      const itemsRef = ref(db2, "redeemable_items");
      const snapshot = await get(itemsRef);
      if (snapshot.exists()) {
        const itemsList = snapshot.val();
        const formattedItemsList = Object.keys(itemsList).map(key => ({
          id: key,
          ...itemsList[key],
          image: itemsList[key].imageUrl.startsWith('data:') 
            ? itemsList[key].imageUrl 
            : `data:image/jpeg;base64,${itemsList[key].imageUrl}`
        }));
        setItems(formattedItemsList);
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error("Error fetching items:", error);
      setErrorMessage("Failed to load items. Please try again.");
      setShowErrorAlert(true);
    } finally {
      setRefreshing(false);
    }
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
          setErrorMessage("");
        });
      }, 2200);
    });
  };

  const openConfirmModal = (item: RedeemItem) => {
    if (userPoints < item.points) {
      showAnimatedError("Not enough points!");
      return;
    }
    if (item.quantity <= 0) {
      showAnimatedError("Item is out of stock!");
      return;
    }
    showDialog('redeem', {
      id: item.id,
      name: item.name,
      points: item.points
    });
  };

  const confirmRedeem = async () => {
    if (!confirmAction?.item?.id) return;
    handleCancel();
    try {
      setShowLoadingModal(true);
      const item = items.find(i => i.id === confirmAction.item.id);
      if (!item) {
        throw new Error('Item not found');
      }
      const updatedPoints = userPoints - item.points;
      const updatedQuantity = item.quantity - 1;

      setUserPoints(updatedPoints);
      await AsyncStorage.setItem('userPoints', updatedPoints.toString());

      const redemptionCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const redemptionHistoryRef = ref(db2, 'redeem_history');
      const newRedemptionRef = push(redemptionHistoryRef);
      await set(newRedemptionRef, {
        userId: user?.uid,
        itemId: item.id,
        itemName: item.name,
        points: item.points,
        quantity: 1,
        code: redemptionCode,
        date: new Date().toISOString(),
        status: 'unclaimed'
      });

      const itemRef = ref(db2, `redeemable_items/${item.id}`);
      await update(itemRef, { quantity: updatedQuantity });

      setItems(prevItems =>
        prevItems.map(i =>
          i.id === item.id ? { ...i, quantity: updatedQuantity } : i
        )
      );

      setShowLoadingModal(false);
      setSuccessMessage(`You redeemed ${item.name}!`);
      setShowSuccessModal(true);
      setTimeout(() => setShowSuccessModal(false), 1200);
    } catch (error) {
      console.error('Error redeeming item:', error);
      setShowLoadingModal(false);
      setErrorMessage('Failed to redeem item. Please try again.');
      setShowErrorAlert(true);
    }
  };

  const handleBackButton = () => {
    showDialog('logout');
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
  }, [showDialog]);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      await AsyncStorage.removeItem('userPoints');
      router.replace('/');
    } catch (error) {
      console.error('Error signing out:', error);
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    }
  };

  const handleConfirmAction = () => {
    if (confirmAction?.type === 'logout') {
      handleLogout();
    } else if (confirmAction?.type === 'redeem') {
      confirmRedeem();
    }
    handleConfirm();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]} edges={['right', 'left', 'bottom']}>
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
          <View style={[styles.successModal, { backgroundColor: COLORS.surface }]}>
            <Ionicons name="checkmark-circle" size={60} color="#0E7AFE" style={{ marginBottom: 12 }} />
            <Text style={[styles.successTitle, { color: COLORS.text.primary }]}>Success</Text>
            <Text style={[styles.successMessage, { color: COLORS.text.secondary }]}>{successMessage}</Text>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={showConfirmModal}
        action={confirmAction}
        onConfirm={handleConfirmAction}
        onCancel={handleCancel}
      />

      <Modal
        visible={showLoadingModal}
        transparent
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.loadingModal, { backgroundColor: COLORS.surface }]}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={[styles.loadingText, { color: COLORS.text.primary }]}>
              Processing Redemption...
            </Text>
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
      <View style={styles.mainContent}>
        <View style={styles.headerContainer}>
          <LinearGradient
            colors={[COLORS.gradient.start, COLORS.gradient.end]}
            style={styles.headerGradient}
          >
            <View style={styles.headerContent}>
              <View style={styles.welcomeContainer}>
                <Pressable style={styles.backButton} onPress={() => router.back()}>
                  <FontAwesome5 name="arrow-left" size={20} color={COLORS.text.light} />
                </Pressable>
                <Text style={[styles.welcomeText, { fontSize: 22 }]}>Redeem Rewards</Text>
                <View style={styles.headerDivider} />
                <Text style={styles.welcomeSubtext}>Exchange your points</Text>
              </View>
              <View style={[styles.headerStats, { backgroundColor: 'rgba(255, 255, 255, 0.1)' }]}>
                <View style={styles.statItem}>
                  <FontAwesome5 name="star" size={20} color={COLORS.text.light} />
                  <Text style={styles.statValue}>{userPoints}</Text>
                  <Text style={styles.statLabel}>Points Available</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        <Pressable 
          style={[styles.historyButton, { backgroundColor: COLORS.primary }]}
          onPress={() => router.push("/redeem/redeem_history")}
        >
          <FontAwesome5 name="history" size={20} color={COLORS.text.light} />
          <Text style={styles.historyButtonText}>View Redemption History</Text>
        </Pressable>

        <FlatList
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <View style={[styles.itemCard, { backgroundColor: COLORS.surface }]}>
              <Image
                source={{ uri: item.image }}
                style={styles.itemImage}
              />
              <View style={styles.itemDetails}>
                <Text style={[styles.itemName, { color: COLORS.text.primary }]}>{item.name}</Text>
                <View style={styles.itemStats}>
                  <View style={styles.statRow}>
                    <FontAwesome5 name="star" size={16} color={COLORS.primary} />
                    <Text style={[styles.pointsRequired, { color: COLORS.text.primary }]}>{item.points} points</Text>
                  </View>
                  <View style={styles.statRow}>
                    <FontAwesome5 name="box" size={16} color={COLORS.secondary} />
                    <Text style={[styles.quantityText, { color: COLORS.text.secondary }]}>{item.quantity} available</Text>
                  </View>
                </View>
                <Pressable
                  style={[
                    styles.redeemButton,
                    (userPoints < item.points || item.quantity <= 0) && styles.redeemButtonDisabled
                  ]}
                  onPress={() => openConfirmModal(item)}
                  disabled={userPoints < item.points || item.quantity <= 0}
                >
                  <Text style={styles.redeemButtonText}>
                    {userPoints < item.points ? 'Insufficient Points' :
                      item.quantity <= 0 ? 'Out of Stock' : 'Redeem Now'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
          refreshing={refreshing}
          onRefresh={fetchItems}
        />

        <View style={[styles.navbar, { backgroundColor: COLORS.surface }]}>
          <Pressable style={styles.navButton} onPress={() => router.replace("/Home")}>
            <FontAwesome5 name="home" size={24} color={COLORS.text.secondary} />
            <Text style={[styles.navButtonTextInactive, { color: COLORS.text.secondary }]}>Home</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/scanner")}>
            <FontAwesome5 name="qrcode" size={24} color={COLORS.text.secondary} />
            <Text style={[styles.navButtonTextInactive, { color: COLORS.text.secondary }]}>Scan QR</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/redeem")}>
            <FontAwesome5 name="gift" size={24} color={COLORS.primary} />
            <Text style={styles.navButtonTextActive}>Redeem</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/profile")}>
            <FontAwesome5 name="user" size={24} color={COLORS.text.secondary} />
            <Text style={[styles.navButtonTextInactive, { color: COLORS.text.secondary }]}>Profile</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mainContent: {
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
    fontSize: 22,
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
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginVertical: 10,
    padding: 15,
    borderRadius: 12,
    elevation: 2,
    shadowColor: COLORS.text.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  historyButtonText: {
    color: COLORS.text.light,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  listContainer: {
    padding: 20,
    paddingBottom: 100,
  },
  itemCard: {
    flexDirection: 'row',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
    shadowColor: COLORS.text.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 15,
  },
  itemDetails: {
    flex: 1,
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  itemStats: {
    marginBottom: 12,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  pointsRequired: {
    fontSize: 14,
    marginLeft: 8,
    fontWeight: '500',
  },
  quantityText: {
    fontSize: 14,
    marginLeft: 8,
  },
  redeemButton: {
    backgroundColor: COLORS.primary,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  redeemButtonDisabled: {
    backgroundColor: COLORS.text.secondary,
    opacity: 0.6,
  },
  redeemButtonText: {
    color: COLORS.text.light,
    fontSize: 14,
    fontWeight: '600',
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
  confirmModal: {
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
    textAlign: "center",
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  confirmMessage: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 0,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successModal: {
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
    textAlign: "center",
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  successMessage: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 0,
  },
  loadingModal: {
    borderRadius: 18,
    padding: 24,
    alignItems: "center",
    shadowColor: "#0E7AFE",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 8,
    minWidth: 240,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 12,
    textAlign: "center",
  },
});