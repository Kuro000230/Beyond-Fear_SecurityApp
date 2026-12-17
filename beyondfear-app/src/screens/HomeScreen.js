import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafety } from '../context/SafetyContext';
import { COLORS } from '../config/constants';

export default function HomeScreen({ onNavigate }) {
  const { contacts, location } = useSafety();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Beyond Fear</Text>
      <Text style={styles.subtitle}>SafeHer Dashboard</Text>

      <View style={styles.statusBox}>
        <Text style={styles.statusLabel}>Contacts saved:</Text>
        <Text style={styles.statusValue}>{contacts.length}</Text>
      </View>

      <View style={styles.statusBox}>
        <Text style={styles.statusLabel}>Location:</Text>
        <Text style={styles.statusValue}>
          {location
            ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
            : 'Not set'}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.sosButton}
        onPress={() => onNavigate('emergency')}
      >
        <Text style={styles.sosText}>SOS</Text>
      </TouchableOpacity>

      <View style={styles.row}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={() => onNavigate('contacts')}
        >
          <Text style={styles.navText}>Contacts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => onNavigate('map')}
        >
          <Text style={styles.navText}>Map</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.navButton}
        onPress={() => onNavigate('fakecall')}
      >
        <Text style={styles.navText}>Fake Call</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.muted,
    marginBottom: 30,
  },
  statusBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: 10,
    width: '100%',
    marginBottom: 10,
    justifyContent: 'space-between',
  },
  statusLabel: {
    color: COLORS.muted,
    fontSize: 14,
  },
  statusValue: {
    color: COLORS.text,
    fontWeight: 'bold',
    fontSize: 14,
  },
  sosButton: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  sosText: {
    color: COLORS.white,
    fontSize: 42,
    fontWeight: 'bold',
  },
  row: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
  },
  navButton: {
    backgroundColor: COLORS.secondary,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    width: '48%',
    alignItems: 'center',
    marginBottom: 10,
  },
  navText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});