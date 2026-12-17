import { router } from 'expo-router';
import { ContactForm } from '@/components/ContactForm';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';

export default function NewContact() {
  return (
    <Screen kind="page">
      <Note>Choose someone who will act quickly if you need help. Ask them first.</Note>
      <ContactForm onSaved={({ id }) => router.replace({ pathname: '/contact/[id]', params: { id } })} />
    </Screen>
  );
}
