import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ListRow } from '@/components/ListRow';
import { LoadError } from '@/components/LoadError';
import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { Segments } from '@/components/Segments';
import { useContacts, useSetReceivesSos, type Contact } from '@/features/contacts';
import { errorMessage } from '@/lib/api';
import { colors, tapHeight } from '@/theme';

const lists = [
  { key: 'mine', label: 'My contacts' },
  { key: 'helping', label: 'People I help' },
] as const;

export default function Circle() {
  const [list, setList] = useState<(typeof lists)[number]['key']>('mine');
  const { data, error, isFetching, refetch } = useContacts();
  const mine = list === 'mine';

  return (
    <Screen
      title={mine ? 'Trusted Contacts' : 'People I Help'}
      subtitle={
        mine ? 'The people who will help you in an emergency.' : 'People who chose you as their trusted contact.'
      }
      bar={<Segments options={lists} selected={list} onSelect={setList} />}
    >
      {mine ? (
        <Button label="Add trusted contact" icon="plus" onPress={() => router.push('/contact/new')} />
      ) : (
        <Button label="Enter a code" icon="plus" onPress={() => router.push('/enter-code')} />
      )}

      {error ? (
        <LoadError
          title={data ? 'This list may be out of date' : "Your contacts didn't load"}
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : null}
      {!data && !error ? <Loading label="Loading your contacts…" /> : null}

      {mine && data?.contacts.length === 0 ? (
        <Card title="No contacts yet">Add someone you trust, such as a parent, sister or friend. Ask them first.</Card>
      ) : null}
      {mine
        ? data?.contacts.map((contact) => (
            <ListRow
              key={contact.id}
              title={contact.name}
              detail={contact.phone}
              status={contact.linked ? 'Connected in the app' : 'SMS and phone calls only'}
              statusColor={contact.linked ? 'safe' : 'textMuted'}
              onPress={() => router.push({ pathname: '/contact/[id]', params: { id: contact.id } })}
            >
              <SosSwitch contact={contact} />
            </ListRow>
          ))
        : null}

      {!mine && data?.trustedBy.length === 0 ? (
        <Card title="Nobody yet">If someone gave you a code, tap “Enter a code” to connect with them.</Card>
      ) : null}
      {!mine
        ? data?.trustedBy.map((person) => (
            <ListRow key={person.id} title={person.name} detail="You are their trusted contact" />
          ))
        : null}
    </Screen>
  );
}

function SosSwitch({ contact }: { contact: Contact }) {
  const { mutate, isPending, variables } = useSetReceivesSos(contact.id);
  const on = isPending ? variables : contact.receivesSos;
  const change = (value: boolean) =>
    mutate(value, { onError: (error) => Alert.alert("This didn't change", errorMessage(error)) });
  return (
    <View style={styles.sos}>
      <AppText variant="label">Receive SOS alerts</AppText>
      <Switch
        accessibilityLabel={`${contact.name} receives SOS alerts`}
        value={on}
        disabled={isPending}
        onValueChange={change}
        trackColor={{ false: colors.controlBorder, true: colors.primary }}
        thumbColor={colors.surface}
        ios_backgroundColor={colors.controlBorder}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sos: {
    minHeight: tapHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
