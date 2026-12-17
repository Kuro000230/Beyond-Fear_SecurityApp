import { createContext, useContext, useState } from 'react';

const SafetyContext = createContext(null);

export function SafetyProvider({ children }) {
  const [contacts, setContacts] = useState([]);
  const [location, setLocation] = useState(null);
  const [fakeCallActive, setFakeCallActive] = useState(false);
  const [sosActive, setSosActive] = useState(false);

  const value = {
    contacts,
    setContacts,
    location,
    setLocation,
    fakeCallActive,
    setFakeCallActive,
    sosActive,
    setSosActive,
  };

  return (
    <SafetyContext.Provider value={value}>
      {children}
    </SafetyContext.Provider>
  );
}

export function useSafety() {
  const ctx = useContext(SafetyContext);
  if (!ctx) {
    throw new Error('useSafety must be used inside SafetyProvider');
  }
  return ctx;
}