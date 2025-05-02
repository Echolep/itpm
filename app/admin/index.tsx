import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Image,
  TextInput,
  SafeAreaView,
  Animated,
  Modal,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  TouchableWithoutFeedback,
  RefreshControl,
} from "react-native";
import { getDatabase, ref, get, remove, set } from "firebase/database";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import FIREBASE_APP from "../firebaseConfig";
import Ionicons from "react-native-vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";

const { width, height } = Dimensions.get("window");

type RedeemItem = {
  id: number;
  name: string;
  points: number;
  quantity: number;
  imageUrl: string;
};

const MENU_WIDTH = Math.min(width * 0.75, 300);

const ErrorAlert = ({ message, visible, onHide }) => {
  const errorAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      errorAnim.setValue(0);
      Animated.timing(errorAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        Animated.sequence([
          Animated.timing(shakeAnim, {
            toValue: 10,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: -10,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: 0,
            duration: 100,
            useNativeDriver: true,
          }),
        ]).start();
        setTimeout(() => {
          Animated.timing(errorAnim, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }).start(onHide);
        }, 2200);
      });
    }
  }, [visible]);

  return (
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
            { translateX: shakeAnim },
          ],
        },
      ]}
      pointerEvents="none"
    >
      <Ionicons name="alert-circle" size={22} color="#fff" style={{ marginRight: 8 }} />
      <Text style={styles.errorAlertText}>{message}</Text>
    </Animated.View>
  );
};

const SuccessModal = ({ visible, message, onClose }) => {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => onClose(), 1200);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.successModal}>
          <Ionicons name="checkmark-circle" size={60} color="#2563EB" style={{ marginBottom: 12 }} />
          <Text style={styles.successTitle}>Success</Text>
          <Text style={styles.successMessage}>{message}</Text>
        </View>
      </View>
    </Modal>
  );
};

const ConfirmModal = ({ visible, title, message, onCancel, onConfirm }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
    <View style={styles.modalOverlay}>
      <View style={styles.confirmModal}>
        <Ionicons name="trash" size={48} color="#EF4444" style={{ marginBottom: 16 }} />
        <Text style={styles.confirmTitle}>{title}</Text>
        <Text style={styles.confirmMessage}>{message}</Text>
        <View style={{ flexDirection: "row", marginTop: 28 }}>
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: "#E5E7EB", marginRight: 10 }]}
            onPress={onCancel}
          >
            <Text style={[styles.confirmButtonText, { color: "#2563EB" }]}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: "#EF4444" }]}
            onPress={onConfirm}
          >
            <Text style={[styles.confirmButtonText, { color: "#fff" }]}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

const DashboardCard = ({ title, value, icon, colors }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <Animated.View style={[styles.dashboardCard, { transform: [{ scale: scaleAnim }] }]}>
        <LinearGradient colors={colors} style={styles.dashboardCardGradient}>
          <Ionicons name={icon} size={28} color="#fff" style={styles.dashboardIcon} />
          <Text style={styles.dashboardValue}>{value}</Text>
          <Text style={styles.dashboardTitle}>{title}</Text>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
};

export default function AdminPanel() {
  const db = getDatabase(FIREBASE_APP);
  const db2 = getFirestore(FIREBASE_APP);

  const [errorAlert, setErrorAlert] = useState<{ message: string } | null>(null);
  const [successModal, setSuccessModal] = useState<{ message: string } | null>(null);
  const [dashboardData, setDashboardData] = useState({
    totalUsers: 0,
    totalRedeemedPoints: 0,
    totalItems: 0,
    totalRedeemedItems: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshingDashboard, setRefreshingDashboard] = useState(false);
  const [refreshingUsers, setRefreshingUsers] = useState(false);
  const [refreshingItems, setRefreshingItems] = useState(false);
  const [refreshingHistory, setRefreshingHistory] = useState(false);
  const [refreshingNotifications, setRefreshingNotifications] = useState(false);

  const [sidebarVisible, setSidebarVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(-MENU_WIDTH)).current;
  const [activeMenu, setActiveMenu] = useState("Dashboard");

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const usersRef = collection(db2, "users");
      const usersSnapshot = await getDocs(usersRef);
      const userDocs = usersSnapshot.docs.filter(doc => doc.data().accountType === "user");
      const totalUsers = userDocs.length;

      const historyRef = ref(db, "redeem_history");
      const historySnapshot = await get(historyRef);
      const redeemHistory = historySnapshot.exists() ? Object.values(historySnapshot.val()) : [];
      const totalRedeemedPoints = redeemHistory.reduce((sum, item: any) => sum + item.points, 0);
      const totalRedeemedItems = redeemHistory.length;

      const itemsRef = ref(db, "redeemable_items");
      const itemsSnapshot = await get(itemsRef);
      const items = itemsSnapshot.exists()
        ? Object.values(itemsSnapshot.val()).map((item: any) => item.quantity)
        : [];
      const totalItems = items.reduce((sum, qty) => sum + qty, 0);

      setDashboardData({
        totalUsers,
        totalRedeemedPoints,
        totalItems,
        totalRedeemedItems,
      });
    } catch (error) {
      setErrorAlert({ message: "Failed to load dashboard data!" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefreshDashboard = async () => {
    setRefreshingDashboard(true);
    await fetchDashboardData();
    setRefreshingDashboard(false);
  };

  const enableSystem = async () => {
    try {
      await set(ref(db, "systemDisabled"), false);
      setSuccessModal({ message: "System re-enabled!" });
    } catch (error) {
      setErrorAlert({ message: "Failed to enable system!" });
    }
  };

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: sidebarVisible ? 0 : -MENU_WIDTH,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [sidebarVisible]);

  const closeSidebar = () => {
    setSidebarVisible(false);
  };

  const DashboardView = () => (
    <View style={{ flex: 1 }}>
      <View style={styles.dashboardContainer}>
        {loading ? (
          <Text style={styles.loadingText}>Loading Dashboard...</Text>
        ) : (
          <ScrollView
            contentContainerStyle={styles.dashboardGrid}
            refreshControl={
              <RefreshControl refreshing={refreshingDashboard} onRefresh={onRefreshDashboard} />
            }
          >
            <DashboardCard
              title="Total Users"
              value={dashboardData.totalUsers}
              icon="people"
              colors={["#2563EB", "#3B82F6"]}
            />
            <DashboardCard
              title="Redeemed Points"
              value={dashboardData.totalRedeemedPoints}
              icon="star"
              colors={["#10B981", "#34D399"]}
            />
            <DashboardCard
              title="Available Items"
              value={dashboardData.totalItems}
              icon="gift"
              colors={["#8B5CF6", "#A78BFA"]}
            />
            <DashboardCard
              title="Redeemed Items"
              value={dashboardData.totalRedeemedItems}
              icon="checkmark-circle"
              colors={["#F59E0B", "#FBBF24"]}
            />
          </ScrollView>
        )}
      </View>
    </View>
  );

  const UsersTable = () => {
    const [users, setUsers] = useState([]);
    const [tabLoading, setTabLoading] = useState(true);

    const fetchUsers = async () => {
      setTabLoading(true);
      try {
        const usersRef = collection(db2, "users");
        const snapshot = await getDocs(usersRef);
        if (!snapshot.empty) {
          const filteredUsers = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(user => user.accountType === "user");
          setUsers(filteredUsers);
        } else {
          setUsers([]);
        }
      } catch (error) {
        setUsers([]);
        setErrorAlert({ message: "Failed to fetch users!" });
      } finally {
        setTabLoading(false);
      }
    };

    useEffect(() => {
      fetchUsers();
    }, []);

    const onRefresh = async () => {
      setRefreshingUsers(true);
      await fetchUsers();
      setRefreshingUsers(false);
    };

    return (
      <ScrollView
        style={styles.tabContent}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={<RefreshControl refreshing={refreshingUsers} onRefresh={onRefresh} />}
      >
        {tabLoading ? (
          <Text style={styles.loadingText}>Loading Users...</Text>
        ) : users.length === 0 ? (
          <Text style={styles.emptyText}>No users found.</Text>
        ) : (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="people" size={24} color="#2563EB" style={styles.sectionIcon} />
              <Text style={styles.sectionHeader}>Users</Text>
            </View>
            <View style={styles.tableCard}>
              <View style={styles.tableHeaderRow}>
                <Text style={styles.headerCell}>Email</Text>
                <Text style={styles.headerCell}>Points</Text>
              </View>
              {users.map(user => (
                <View key={user.id} style={styles.tableRow}>
                  <Text style={styles.tableCell}>{user.email}</Text>
                  <Text style={styles.tableCell}>{user.points}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    );
  };

  const RedeemableItems = () => {
    const [redeemableItems, setRedeemableItems] = useState([]);
    const [newItem, setNewItem] = useState({
      id: 0,
      name: "",
      points: 0,
      quantity: 0,
      imageUrl: "",
    });
    const [updatedQuantity, setUpdatedQuantity] = useState({});
    const [formErrors, setFormErrors] = useState({});
    const [formTouched, setFormTouched] = useState({});
    const [confirmRemoveId, setConfirmRemoveId] = useState(null);
    const [tabLoading, setTabLoading] = useState(true);

    const validateForm = (item) => {
      const errors = {};
      if (!item.name.trim()) errors.name = "Name required";
      if (!item.points || item.points <= 0) errors.points = "Points must be > 0";
      if (!item.quantity || item.quantity <= 0) errors.quantity = "Quantity must be > 0";
      if (!item.imageUrl.trim()) errors.imageUrl = "Image URL required";
      return errors;
    };

    const fetchItems = async () => {
      setTabLoading(true);
      try {
        const itemsRef = ref(db, "redeemable_items");
        const snapshot = await get(itemsRef);
        if (snapshot.exists()) {
          setRedeemableItems(
            Object.keys(snapshot.val()).map(key => ({
              id: parseInt(key),
              ...snapshot.val()[key],
            }))
          );
        } else {
          setRedeemableItems([]);
        }
      } catch (error) {
        setRedeemableItems([]);
        setErrorAlert({ message: "Failed to fetch items!" });
      } finally {
        setTabLoading(false);
      }
    };

    useEffect(() => {
      fetchItems();
    }, []);

    const onRefresh = async () => {
      setRefreshingItems(true);
      await fetchItems();
      setRefreshingItems(false);
    };

    const removeItem = async (id) => {
      try {
        await remove(ref(db, `redeemable_items/${id}`));
        setRedeemableItems(prev => prev.filter(item => item.id !== id));
        setSuccessModal({ message: "Item removed!" });
      } catch (error) {
        console.error("Failed to remove item:", error);
        setErrorAlert({ message: "Failed to remove item!" });
      }
      setConfirmRemoveId(null);
    };

    const updateQuantity = async (id) => {
      const newQuantity = updatedQuantity[id];
      if (!newQuantity || newQuantity <= 0) {
        setErrorAlert({ message: "Quantity must be greater than zero." });
        return;
      }
      try {
        await set(ref(db, `redeemable_items/${id}/quantity`), newQuantity);
        setRedeemableItems(prev =>
          prev.map(item => (item.id === id ? { ...item, quantity: newQuantity } : item))
        );
        setUpdatedQuantity(prev => ({ ...prev, [id]: 0 }));
        setSuccessModal({ message: "Quantity updated!" });
      } catch {
        setErrorAlert({ message: "Failed to update quantity." });
      }
    };

    const handleInputChange = (field, value) => {
      setNewItem(prev => ({
        ...prev,
        [field]: field === "points" || field === "quantity" ? parseInt(value) || 0 : value,
      }));
      setFormTouched(prev => ({ ...prev, [field]: true }));
      setFormErrors(validateForm({ ...newItem, [field]: value }));
    };

    const addRedeemable = async () => {
      const errors = validateForm(newItem);
      setFormErrors(errors);
      setFormTouched({
        name: true,
        points: true,
        quantity: true,
        imageUrl: true,
      });
      if (Object.keys(errors).length > 0) {
        setErrorAlert({ message: "Please fill all fields." });
        return;
      }
      try {
        const newId = Date.now();
        const itemWithId = { ...newItem, id: newId };
        await set(ref(db, `redeemable_items/${newId}`), itemWithId);
        setRedeemableItems(prev => [...prev, itemWithId]);
        setNewItem({ id: 0, name: "", points: 0, quantity: 0, imageUrl: "" });
        setFormErrors({});
        setFormTouched({});
        setSuccessModal({ message: "Item added!" });
      } catch {
        setErrorAlert({ message: "Failed to add item." });
      }
    };

    return (
      <ScrollView
        style={styles.tabContent}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={<RefreshControl refreshing={refreshingItems} onRefresh={onRefresh} />}
      >
        {tabLoading ? (
          <Text style={styles.loadingText}>Loading Items...</Text>
        ) : redeemableItems.length === 0 && !newItem.name ? (
          <Text style={styles.emptyText}>No items found.</Text>
        ) : (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="gift" size={24} color="#2563EB" style={styles.sectionIcon} />
              <Text style={styles.sectionHeader}>Redeemable Items</Text>
            </View>
            {redeemableItems.map(item => (
              <View key={item.id} style={styles.itemCard}>
                <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
                <View style={styles.itemDetails}>
                  <Text style={styles.itemTitle}>{item.name}</Text>
                  <Text style={styles.itemSubtitle}>
                    {item.points} pts • {item.quantity} available
                  </Text>
                  <View style={styles.actionRow}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.removeButton,
                        pressed && styles.buttonPressed,
                      ]}
                      onPress={() => setConfirmRemoveId(item.id)}
                    >
                      <Text style={styles.buttonText}>Remove</Text>
                    </Pressable>
                    <TextInput
                      style={styles.quantityInput}
                      placeholder="New Qty"
                      keyboardType="numeric"
                      value={
                        updatedQuantity[item.id]
                          ? updatedQuantity[item.id].toString()
                          : ""
                      }
                      onChangeText={text =>
                        setUpdatedQuantity(prev => ({
                          ...prev,
                          [item.id]: parseInt(text) || 0,
                        }))
                      }
                    />
                    <Pressable
                      style={({ pressed }) => [
                        styles.updateButton,
                        pressed && styles.buttonPressed,
                      ]}
                      onPress={() => updateQuantity(item.id)}
                    >
                      <Text style={styles.buttonText}>Update</Text>
                    </Pressable>
                  </View>
                </View>
                <ConfirmModal
                  visible={confirmRemoveId === item.id}
                  title="Remove Item"
                  message="Are you sure you want to remove this item? This cannot be undone."
                  onCancel={() => setConfirmRemoveId(null)}
                  onConfirm={() => removeItem(item.id)}
                />
              </View>
            ))}
            <View style={styles.inputCard}>
              <Text style={styles.inputHeader}>Add New Item</Text>
              <TextInput
                style={[
                  styles.input,
                  formTouched.name && formErrors.name && styles.inputError,
                ]}
                placeholder="Name"
                value={newItem.name}
                onChangeText={text => handleInputChange("name", text)}
                onBlur={() => setFormTouched(prev => ({ ...prev, name: true }))}
              />
              {formTouched.name && formErrors.name && (
                <Text style={styles.errorText}>{formErrors.name}</Text>
              )}
              <TextInput
                style={[
                  styles.input,
                  formTouched.points && formErrors.points && styles.inputError,
                ]}
                placeholder="Points"
                keyboardType="numeric"
                value={newItem.points ? newItem.points.toString() : ""}
                onChangeText={text => handleInputChange("points", text)}
                onBlur={() => setFormTouched(prev => ({ ...prev, points: true }))}
              />
              {formTouched.points && formErrors.points && (
                <Text style={styles.errorText}>{formErrors.points}</Text>
              )}
              <TextInput
                style={[
                  styles.input,
                  formTouched.quantity && formErrors.quantity && styles.inputError,
                ]}
                placeholder="Quantity"
                keyboardType="numeric"
                value={newItem.quantity ? newItem.quantity.toString() : ""}
                onChangeText={text => handleInputChange("quantity", text)}
                onBlur={() => setFormTouched(prev => ({ ...prev, quantity: true }))}
              />
              {formTouched.quantity && formErrors.quantity && (
                <Text style={styles.errorText}>{formErrors.quantity}</Text>
              )}
              <TextInput
                style={[
                  styles.input,
                  formTouched.imageUrl && formErrors.imageUrl && styles.inputError,
                ]}
                placeholder="Image URL"
                value={newItem.imageUrl}
                onChangeText={text => handleInputChange("imageUrl", text)}
                onBlur={() => setFormTouched(prev => ({ ...prev, imageUrl: true }))}
              />
              {formTouched.imageUrl && formErrors.imageUrl && (
                <Text style={styles.errorText}>{formErrors.imageUrl}</Text>
              )}
              <Pressable
                style={({ pressed }) => [styles.addButton, pressed && styles.buttonPressed]}
                onPress={addRedeemable}
              >
                <Text style={styles.buttonText}>Add Item</Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
    );
  };


  const RedeemHistory = () => {
    const [redeemHistory, setRedeemHistory] = useState([]);
    const [tabLoading, setTabLoading] = useState(true);

    const fetchRedeemHistory = async () => {
      setTabLoading(true);
      try {
        const historyRef = ref(db, "redeem_history");
        const snapshot = await get(historyRef);
        if (snapshot.exists()) {
          const sorted = Object.values(snapshot.val()).sort((a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          setRedeemHistory(sorted);
        } else {
          setRedeemHistory([]);
        }
      } catch (error) {
        setRedeemHistory([]);
        setErrorAlert({ message: "Failed to fetch redeem history!" });
      } finally {
        setTabLoading(false);
      }
    };

    useEffect(() => {
      fetchRedeemHistory();
    }, []);

    const onRefresh = async () => {
      setRefreshingHistory(true);
      await fetchRedeemHistory();
      setRefreshingHistory(false);
    };

    return (
      <ScrollView
        style={styles.tabContent}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={<RefreshControl refreshing={refreshingHistory} onRefresh={onRefresh} />}
      >
        {tabLoading ? (
          <Text style={styles.loadingText}>Loading History...</Text>
        ) : redeemHistory.length === 0 ? (
          <Text style={styles.emptyText}>No redeem history found.</Text>
        ) : (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="history" size={24} color="#2563EB" style={styles.sectionIcon} />
              <Text style={styles.sectionHeader}>Redeem History</Text>
            </View>
            {redeemHistory.map((item, index) => (
              <View key={index} style={styles.historyCard}>
                <Text style={styles.historyText}>
                  {item.itemName} - {item.points} points
                </Text>
                <Text style={styles.historyDate}>
                  {item.email} • {item.date ? new Date(item.date).toLocaleString() : "No date"}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    );
  };

 
  const Notifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [tabLoading, setTabLoading] = useState(true);

    const fetchNotifications = async () => {
      setTabLoading(true);
      try {
        const notificationsRef = ref(db, "notifs");
        const snapshot = await get(notificationsRef);
        if (snapshot.exists()) {
          const sorted = Object.keys(snapshot.val())
            .map(key => ({
              id: key,
              ...snapshot.val()[key],
            }))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          setNotifications(sorted);
        } else {
          setNotifications([]);
        }
      } catch (error) {
        setNotifications([]);
        setErrorAlert({ message: "Failed to fetch notifications!" });
      } finally {
        setTabLoading(false);
      }
    };

    useEffect(() => {
      fetchNotifications();
    }, []);

    const onRefresh = async () => {
      setRefreshingNotifications(true);
      await fetchNotifications();
      setRefreshingNotifications(false);
    };

    return (
      <ScrollView
        style={styles.tabContent}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={<RefreshControl refreshing={refreshingNotifications} onRefresh={onRefresh} />}
      >
        {tabLoading ? (
          <Text style={styles.loadingText}>Loading Notifications...</Text>
        ) : notifications.length === 0 ? (
          <Text style={styles.emptyText}>No notifications found.</Text>
        ) : (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="notifications" size={24} color="#2563EB" style={styles.sectionIcon} />
              <Text style={styles.sectionHeader}>Notifications</Text>
            </View>
            {notifications.map(item => (
              <View key={item.id} style={styles.notificationCard}>
                <Text style={styles.notificationText}>
                  {item.message} - {item.date ? new Date(item.date).toLocaleString() : ""}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    );
  };

  const renderContent = () => {
    switch (activeMenu) {
      case "Dashboard":
        return <DashboardView />;
      case "Users":
        return <UsersTable />;
      case "Items":
        return <RedeemableItems />;
      case "Redemption History":
        return <RedeemHistory />;
      case "Notifications":
        return <Notifications />;
      default:
        return <DashboardView />;
    }
  };

  const menuItems = [
    { key: "Dashboard", icon: "grid" },
    { key: "Users", icon: "people" },
    { key: "Items", icon: "gift" },
    { key: "Redemption History", icon: "time" },
    { key: "Notifications", icon: "notifications" },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      {errorAlert && (
        <ErrorAlert
          message={errorAlert.message}
          visible={!!errorAlert}
          onHide={() => setErrorAlert(null)}
        />
      )}
      {successModal && (
        <SuccessModal
          message={successModal.message}
          visible={!!successModal}
          onClose={() => setSuccessModal(null)}
        />
      )}
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => setSidebarVisible(true)} style={styles.menuButton}>
          <Ionicons name="menu" size={32} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>SmartBot RVM</Text>
        <Pressable
          style={({ pressed }) => [styles.enableButton, pressed && styles.buttonPressed]}
          onPress={enableSystem}
        >
          <Text style={styles.enableButtonText}>Enable System</Text>
        </Pressable>
      </View>

      {/* Sidebar with overlay */}
      {sidebarVisible && (
        <TouchableWithoutFeedback onPress={closeSidebar}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
      )}
      <Animated.View style={[styles.sidebar, { transform: [{ translateX: slideAnim }] }]}>
        <View style={styles.sidebarHeader}>
          <Text style={styles.sidebarTitle}>Menu</Text>
          <Pressable onPress={() => setSidebarVisible(false)}>
            <Ionicons name="close" size={28} color="#333" />
          </Pressable>
        </View>
        {menuItems.map(item => (
          <Pressable
            key={item.key}
            style={[
              styles.menuItem,
              activeMenu === item.key && styles.menuItemActive,
            ]}
            onPress={() => {
              setActiveMenu(item.key);
              setSidebarVisible(false);
            }}
          >
            <Ionicons
              name={item.icon}
              size={24}
              color={activeMenu === item.key ? "#2563EB" : "#444"}
              style={{ marginRight: 12 }}
            />
            <Text style={[styles.menuItemText, activeMenu === item.key && { color: "#2563EB", fontWeight: "700" }]}>
              {item.key}
            </Text>
          </Pressable>
        ))}
      </Animated.View>

      {/* Main Content */}
      <View style={styles.contentContainer}>{renderContent()}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    height: 80,
    paddingHorizontal: 16,
    backgroundColor: "#2563EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  menuButton: {
    padding: 4,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
  },
  enableButton: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  enableButtonText: {
    color: "#2563EB",
    fontSize: 14,
    fontWeight: "600",
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  overlay: {
    position: "absolute",
    top: 80,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sidebar: {
    position: "absolute",
    top: 80,
    bottom: 0,
    left: 0,
    width: MENU_WIDTH,
    backgroundColor: "#fff",
    zIndex: 10,
    paddingTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 8,
  },
  sidebarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#333",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuItemActive: {
    backgroundColor: "#E0E7FF",
    borderLeftWidth: 4,
    borderLeftColor: "#2563EB",
  },
  menuItemText: {
    fontSize: 16,
    color: "#444",
  },
  contentContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  dashboardContainer: {
    padding: 16,
  },
  dashboardGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  dashboardCard: {
    width: (width - 48) / 2,
    marginBottom: 16,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  dashboardCardGradient: {
    padding: 16,
    alignItems: "center",
  },
  dashboardIcon: {
    marginBottom: 8,
  },
  dashboardTitle: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "600",
    textTransform: "uppercase",
  },
  dashboardValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 4,
  },
  loadingText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    marginVertical: 20,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    marginVertical: 20,
  },
  tabContent: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  sectionCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionIcon: {
    marginRight: 8,
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1F2937",
  },
  tableCard: {
    borderRadius: 12,
    overflow: "hidden",
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  tableCell: {
    flex: 1,
    fontSize: 16,
    color: "#1F2937",
    textAlign: "center",
  },
  headerCell: {
    flex: 1,
    fontWeight: "600",
    fontSize: 16,
    color: "#1F2937",
    textAlign: "center",
  },
  itemCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    alignItems: "center",
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "#E5E7EB",
  },
  itemDetails: {
    flex: 1,
    justifyContent: "center",
  },
  itemTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
  },
  itemSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginVertical: 4,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  removeButton: {
    backgroundColor: "#EF4444",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  updateButton: {
    backgroundColor: "#2563EB",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginLeft: 8,
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    fontSize: 16,
    width: 80,
    backgroundColor: "#fff",
  },
  addButton: {
    backgroundColor: "#2563EB",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 12,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
    textAlign: "center",
  },
  inputCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputHeader: {
    fontWeight: "600",
    fontSize: 16,
    marginBottom: 12,
    color: "#1F2937",
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    padding: 12,
    marginBottom: 12,
    borderRadius: 8,
    fontSize: 16,
    backgroundColor: "#fff",
  },
  inputError: {
    borderColor: "#EF4444",
    backgroundColor: "#FEF2F2",
  },
  errorText: {
    color: "#EF4444",
    fontSize: 13,
    marginBottom: 8,
    marginLeft: 4,
  },
  historyCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  historyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
  },
  historyDate: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },
  notificationCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  notificationText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
  },
  errorAlert: {
    position: "absolute",
    top: 40,
    left: 16,
    right: 16,
    zIndex: 100,
    backgroundColor: "#EF4444",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  errorAlertText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  successModal: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
    minWidth: 280,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#2563EB",
    textAlign: "center",
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 16,
    color: "#1F2937",
    textAlign: "center",
  },
  confirmModal: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
    minWidth: 280,
    maxWidth: 340,
  },
  confirmTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#EF4444",
    textAlign: "center",
    marginBottom: 8,
  },
  confirmMessage: {
    fontSize: 16,
    color: "#1F2937",
    textAlign: "center",
    marginBottom: 16,
  },
  confirmButton: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: "center",
    marginHorizontal: 8,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
