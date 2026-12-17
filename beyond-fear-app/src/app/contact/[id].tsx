import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Share } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ContactForm } from '@/components/ContactForm';
import { FormError } from '@/components/FormError';
import { LoadError } from '@/components/LoadError';
import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { useContacts, useCreateInvite, useDeleteContact, type Contact } from '@/features/contacts';

export default function ContactPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, isFetching, refetch } = useContacts();
  const contact = data?.contacts.find((c) => c.id === id);

  return (
    <Screen kind="page" title={contact?.name} subtitle={contact?.phone}>
      {contact ? (
        <>
          <Connection contact={contact} />
          <ContactForm key={contact.name + contact.phone} contact={contact} onSaved={() => router.back()} />
          <Delete contact={contact} />
        </>
      ) : error ? (
        <LoadError title="This contact didn't load" error={error} onRetry={refetch} retrying={isFetching} />
      ) : isFetching ? (
        <Loading />
      ) : (
        <Card title="Contact not found">It may have been deleted.</Card>
      )}
    </Screen>
  );
}

/** Shows whether the contact uses the app, and invites them if not. */
function Connection({ contact }: { contact: Contact }) {
  const { mutate, data: invite, isPending, error } = useCreateInvite(contact.id);
  // While a code is on screen, watch for the moment they use it.
  useContacts({ refetchInterval: invite && !contact.linked ? 4000 : false });

  if (contact.linked) {
    return (
      <Card tone="safe" title="Connected in the app">
        {`${contact.name} can get your SOS alerts in the app, and the journeys you share with them.`}
      </Card>
    );
  }
  if (invite) {
    const message =
      `Please be my trusted contact in the Beyond Fear app. Sign in, open Circle, ` +
      `then People I help, tap "Enter a code" and type ${invite.code}. The code works for 24 hours.`;
    return (
      <Card tone="info" title={`Code for ${contact.name}`}>
        <AppText
          variant="title"
          selectable
          style={{ letterSpacing: 2 }}
          accessibilityLabel={invite.code.split('').join(' ')}
        >
          {invite.code}
        </AppText>
        <AppText variant="small">Give this code only to {contact.name}. It works once, for 24 hours.</AppText>
        <Button label="Share the code" icon="share-2" onPress={() => Share.share({ message }).catch(() => {})} />
      </Card>
    );
  }
  return (
    <Card title="SMS and phone calls only">
      <AppText variant="small" color="textMuted">
        To see your SOS alerts and journeys in the app, {contact.name} needs their own account and a code from you.
      </AppText>
      <FormError error={error} />
      <Button label="Create a code" variant="secondary" busy={isPending} onPress={() => mutate()} />
    </Card>
  );
}

function Delete({ contact }: { contact: Contact }) {
  const { mutate, isPending, error } = useDeleteContact(contact.id);
  const confirm = () =>
    Alert.alert(`Delete ${contact.name}?`, 'They will stop getting your alerts and journeys straight away.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => mutate(undefined, { onSuccess: () => router.back() }) },
    ]);
  return (
    <>
      <FormError error={error} />
      <Button label="Delete contact" variant="secondary" busy={isPending} onPress={confirm} />
    </>
  );
}
