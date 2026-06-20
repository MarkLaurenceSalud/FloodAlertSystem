import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, StatusBar, SafeAreaView } from 'react-native';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue } from 'firebase/database';

// Firebase configuration using your database URL
const firebaseConfig = {
  databaseURL: "https://embedded-finals-f4862-default-rtdb.asia-southeast1.firebasedatabase.app/"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const statusRef = ref(db, 'flood_status');
    
    // Subscribe to Firebase Realtime Database updates in real time
    const unsubscribe = onValue(statusRef, (snapshot) => {
      if (snapshot.exists()) {
        setData(snapshot.val());
        setConnected(true);
      } else {
        // Fallback default structure
        setData({ level: 0, status: "NORMAL" });
        setConnected(true);
      }
      setLoading(false);
    }, (error) => {
      console.error(error);
      setConnected(false);
      setLoading(false);
    });

    // Clean up subscription on component unmount
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00ffcc" />
        <Text style={styles.loadingText}>Loading HydroGuard...</Text>
      </View>
    );
  }

  const level = data?.level ?? 0;
  const status = data?.status ?? "NORMAL";

  // Dynamic UI theme styling based on the current water level
  const getStatusStyles = (lvl) => {
    switch (lvl) {
      case 1:
        return {
          bgColor: 'rgba(234, 179, 8, 0.15)', // Glassmorphic yellow
          borderColor: '#eab308',
          glowColor: '#eab308',
          textColor: '#fef08a',
          badgeText: '⚠️ LEVEL 1 ALERT',
          message: 'Minor water rise detected. Keep monitoring.',
        };
      case 2:
        return {
          bgColor: 'rgba(249, 115, 22, 0.15)', // Glassmorphic orange
          borderColor: '#f97316',
          glowColor: '#f97316',
          textColor: '#ffedd5',
          badgeText: '⚠️⚠️ LEVEL 2 ALERT',
          message: 'Water level rising significantly. Prepare alert protocols.',
        };
      case 3:
        return {
          bgColor: 'rgba(239, 68, 68, 0.2)', // Glassmorphic red
          borderColor: '#ef4444',
          glowColor: '#ef4444',
          textColor: '#fee2e2',
          badgeText: '🚨 CRITICAL ALERT',
          message: 'DANGER: Extreme flood detected! Evacuate immediately!',
        };
      default:
        return {
          bgColor: 'rgba(34, 197, 94, 0.15)', // Glassmorphic green
          borderColor: '#22c55e',
          glowColor: '#22c55e',
          textColor: '#dcfce7',
          badgeText: '✅ SYSTEM NORMAL',
          message: 'No flooding detected. Water levels are safe.',
        };
    }
  };

  const ui = getStatusStyles(level);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* App Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>HydroGuard</Text>
        <Text style={styles.headerSubtitle}>IoT Flood Monitoring System</Text>
      </View>

      {/* Main Status Panel Card */}
      <View style={[styles.card, { backgroundColor: ui.bgColor, borderColor: ui.borderColor }]}>
        
        {/* Glow Ring/Gauge */}
        <View style={[styles.gauge, { borderColor: ui.borderColor, shadowColor: ui.glowColor }]}>
          <Text style={[styles.gaugeNumber, { color: ui.borderColor }]}>{level}</Text>
          <Text style={styles.gaugeLabel}>WATER LEVEL</Text>
        </View>

        <Text style={[styles.statusBadge, { color: ui.textColor, backgroundColor: ui.borderColor + '30' }]}>
          {ui.badgeText}
        </Text>

        <Text style={styles.messageText}>{ui.message}</Text>
      </View>

      {/* Connectivity & Database Info Footer */}
      <View style={styles.footer}>
        <View style={styles.statusRow}>
          <View style={[styles.dot, { backgroundColor: connected ? '#22c55e' : '#ef4444' }]} />
          <Text style={styles.connectionText}>
            {connected ? 'Real-time Link Active' : 'Disconnected from Cloud'}
          </Text>
        </View>
        <Text style={styles.dbText}>Host: Firebase RTDB</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0f1d', // Sleek deep space dark mode background
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0a0f1d',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#94a3b8',
    marginTop: 16,
    fontSize: 16,
  },
  header: {
    marginTop: 40,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  card: {
    borderWidth: 1.5,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    marginVertical: 40,
    // iOS Shadow for glassmorphism
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  gauge: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    // Shadow for glow effect
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
  },
  gaugeNumber: {
    fontSize: 64,
    fontWeight: 'bold',
  },
  gaugeLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '600',
    letterSpacing: 2,
    marginTop: -4,
  },
  statusBadge: {
    fontSize: 14,
    fontWeight: 'bold',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    textAlign: 'center',
  },
  messageText: {
    color: '#94a3b8',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  connectionText: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '500',
  },
  dbText: {
    color: '#475569',
    fontSize: 11,
  },
});