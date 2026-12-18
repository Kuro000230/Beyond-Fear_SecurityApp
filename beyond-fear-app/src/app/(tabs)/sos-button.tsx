import { Redirect } from 'expo-router';

/** Only holds the place of the big SOS button in the tab bar. The button itself opens the SOS screens. */
export default function SosButtonPlace() {
  return <Redirect href="/" />;
}
