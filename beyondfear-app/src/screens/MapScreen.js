import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafety } from '../context/SafetyContext';
import { COLORS } from '../config/constants';

export default function MapScreen({ onNavigate }) {
    const { location, setLocation } = useSafety();
    const [loading, setLoading] = useState(false);

    const getLocation = () => {
        setLoading(true);
        // Demo coordinates for now.
        // Real GPS will replace this once expo-location installs successfully.
        setTimeout(() => {
            setLocation({
                latitude: 16.8409,
                longitude: 96.1735,
            });
            setLoading(false);
        }, 800);
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity onPress={() => onNavigate('home')}>
                <Text style={styles.back}>← Back</Text>
            </TouchableOpacity>

            <Text style={styles.title}>My Location</Text>

            <View style={styles.mapPlaceholder}>
                <Text style={styles.mapIcon}>📍</Text>
                <Text style={styles.mapText}>
                    {location
                        ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
                        : 'No location yet'}
                </Text>
                <Text style={styles.mapSubtext}>
                    {location
                        ? 'Location loaded from device'
                        : 'Tap "Get My Location" below'}
                </Text>
            </View>

            <TouchableOpacity
                style={styles.button}
                onPress={getLocation}
                disabled={loading}
            >
                <Text style={styles.buttonText}>
                    {loading ? 'Getting location...' : 'Get My Location'}
                </Text>
            </TouchableOpacity>

            {location && (
                <TouchableOpacity
                    style={styles.shareButton}
                    onPress={() =>
                        Alert.alert(
                            'Share Location',
                            `Send this to your emergency contacts:\n\nhttps://maps.google.com/?q=${location.latitude},${location.longitude}`
                        )
                    }
                >
                    <Text style={styles.shareText}>Share Location</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        paddingTop: 50,
        paddingHorizontal: 20,
    },
    back: {
        color: COLORS.secondary,
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 10,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: 20,
    },
    mapPlaceholder: {
        width: '100%',
        height: 220,
        backgroundColor: COLORS.white,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#DDE5E9',
    },
    mapIcon: {
        fontSize: 40,
        marginBottom: 8,
    },
    mapText: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.text,
    },
    mapSubtext: {
        fontSize: 12,
        color: COLORS.muted,
        marginTop: 6,
    },
    button: {
        backgroundColor: COLORS.secondary,
        padding: 16,
        borderRadius: 10,
        alignItems: 'center',
        marginBottom: 10,
    },
    buttonText: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '600',
    },
    shareButton: {
        backgroundColor: COLORS.success,
        padding: 16,
        borderRadius: 10,
        alignItems: 'center',
    },
    shareText: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '600',
    },
});