import { useState } from 'react';
import { SafetyProvider } from './src/context/SafetyContext';
import HomeScreen from './src/screens/HomeScreen';
import ContactsScreen from './src/screens/ContactsScreen';
import MapScreen from './src/screens/MapScreen';

export default function App() {
    const [screen, setScreen] = useState('home');

    return (
        <SafetyProvider>
            {screen === 'home' && <HomeScreen onNavigate={setScreen} />}
            {screen === 'contacts' && <ContactsScreen onNavigate={setScreen} />}
            {screen === 'map' && <MapScreen onNavigate={setScreen} />}
        </SafetyProvider>
    );
}