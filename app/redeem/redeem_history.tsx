import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Alert,
  SafeAreaView,
  Dimensions,
  Pressable,
  StatusBar as RNStatusBar,
  Platform,
  StatusBar,
} from "react-native";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import FIREBASE_APP from "../firebaseConfig";
import { getDatabase, ref, query, orderByChild, equalTo, get } from "firebase/database";
import { Stack, useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';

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

const FILTER_OPTIONS = {
  ALL: 'all',
  TODAY: 'today',
  WEEK: 'week',
  MONTH: 'month',
};

export default function RedeemHistoryScreen() {
  const [history, setHistory] = useState<any[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<any[]>([]);
  const [totalPoints, setTotalPoints] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState(FILTER_OPTIONS.ALL);
  const db = getFirestore(FIREBASE_APP);
  const auth = getAuth();
  const user = auth.currentUser;
  const router = useRouter();

  const filterHistory = (data: any[], filter: string) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    return data.filter(item => {
      const itemDate = new Date(item.date);
      switch (filter) {
        case FILTER_OPTIONS.TODAY:
          return itemDate >= today;
        case FILTER_OPTIONS.WEEK:
          return itemDate >= weekAgo;
        case FILTER_OPTIONS.MONTH:
          return itemDate >= monthAgo;
        default:
          return true;
      }
    });
  };

  useEffect(() => {
    const fetchRedeemHistory = async () => {
      if (!user) return;
      const db2 = getDatabase(FIREBASE_APP);
      const historyRef = ref(db2, "redeem_history");
      const userHistoryQuery = query(
        historyRef,
        orderByChild("userId"),
        equalTo(user.uid)
      );

      try {
        const snapshot = await get(userHistoryQuery);
        if (snapshot.exists()) {
          const historyList = snapshot.val();
          const historyArray = Object.keys(historyList).map((key) => ({
            id: key,
            ...historyList[key],
          }));

          historyArray.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          
          setHistory(historyArray);
          const filtered = filterHistory(historyArray, selectedFilter);
          setFilteredHistory(filtered);
          
          const total = filtered.reduce((sum, item) => sum + item.points, 0);
          setTotalPoints(total);
        } else {
          setHistory([]);
          setFilteredHistory([]);
          setTotalPoints(0);
        }
      } catch (error) {
        console.error("Error fetching redeem history:", error);
        Alert.alert("Error", "Failed to load redemption history");
      }
    };

    fetchRedeemHistory();
  }, [user, selectedFilter]);

  const handleFilterChange = (filter: string) => {
    setSelectedFilter(filter);
  };

  const renderFilterButton = (filter: string, label: string) => (
    <Pressable
      style={[
        styles.filterButton,
        selectedFilter === filter && styles.filterButtonActive
      ]}
      onPress={() => handleFilterChange(filter)}
    >
      <Text
        style={[
          styles.filterButtonText,
          selectedFilter === filter && styles.filterButtonTextActive
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  const renderHistoryItem = ({ item }: { item: any }) => (
    <View style={styles.historyCard}>
      <View style={styles.cardHeader}>
        <FontAwesome5 name="gift" size={20} color={COLORS.primary} />
        <Text style={styles.itemName}>{item.itemName}</Text>
      </View>
      <View style={styles.cardContent}>
        <View style={styles.pointsContainer}>
          <FontAwesome5 name="star" size={16} color={COLORS.primary} />
          <Text style={styles.pointsText}>{item.points} points</Text>
        </View>
        <Text style={styles.dateText}>
          {new Date(item.date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['right', 'left', 'bottom']}>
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
              <View style={styles.headerPattern}>
                <View style={[styles.patternCircle, { left: -width / 4 }]} />
                <View style={[styles.patternCircle, { right: -width / 4 }]} />
              </View>
              
              <View style={styles.welcomeContainer}>
                <Pressable style={styles.backButton} onPress={() => router.back()}>
                  <FontAwesome5 name="arrow-left" size={20} color={COLORS.text.light} />
                </Pressable>
                   <Text style={[styles.welcomeText, { fontSize: 22 }]}>Redemption History</Text>
                <View style={styles.headerDivider} />
                <Text style={styles.welcomeSubtext}>Track your rewards</Text>
              </View>
              <View style={styles.headerStats}>
                <View style={styles.statItem}>
                  <FontAwesome5 name="star" size={20} color={COLORS.text.light} />
                  <Text style={styles.statValue}>{totalPoints}</Text>
                  <Text style={styles.statLabel}>Points Redeemed</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.filterContainer}>
          {renderFilterButton(FILTER_OPTIONS.ALL, 'All')}
          {renderFilterButton(FILTER_OPTIONS.TODAY, 'Today')}
          {renderFilterButton(FILTER_OPTIONS.WEEK, 'This Week')}
          {renderFilterButton(FILTER_OPTIONS.MONTH, 'This Month')}
        </View>

        <FlatList
          data={filteredHistory}
          keyExtractor={(item) => item.id}
          renderItem={renderHistoryItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FontAwesome5 name="history" size={50} color={COLORS.text.secondary} />
              <Text style={styles.emptyText}>No redemption history for this period</Text>
            </View>
          }
        />

        <View style={styles.navbar}>
          <Pressable style={styles.navButton} onPress={() => router.replace("/Home")}>
            <FontAwesome5 name="home" size={24} color={COLORS.text.secondary} />
            <Text style={styles.navButtonTextInactive}>Home</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/scanner")}>
            <FontAwesome5 name="qrcode" size={24} color={COLORS.text.secondary} />
            <Text style={styles.navButtonTextInactive}>Scan QR</Text>
          </Pressable>
          <Pressable style={styles.navButton} onPress={() => router.replace("/redeem")}>
            <FontAwesome5 name="gift" size={24} color={COLORS.primary} />
            <Text style={styles.navButtonTextActive}>Redeem</Text>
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
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    marginBottom: 10,
    elevation: 2,
    shadowColor: COLORS.text.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  filterButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    elevation: 1,
    shadowColor: COLORS.text.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
  },
  filterButtonText: {
    fontSize: 12,
    color: COLORS.text.secondary,
    fontWeight: '500',
  },
  filterButtonTextActive: {
    color: COLORS.text.light,
  },
  listContainer: {
    padding: 20,
    paddingBottom: 100,
  },
  historyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
    shadowColor: COLORS.text.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginLeft: 10,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pointsText: {
    fontSize: 16,
    color: COLORS.primary,
    marginLeft: 8,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 14,
    color: COLORS.text.secondary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    margin: 20,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.text.secondary,
    marginTop: 10,
    textAlign: 'center',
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
});