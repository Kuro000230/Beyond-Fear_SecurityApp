import { router } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { FormError } from '@/components/FormError';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { useAcceptInvite } from '@/features/contacts';

export default function EnterCode() {
  const [code, setCode] = useState('');
  const { mutate, data, isPending, error } = useAcceptInvite();

  if (data) {
    return (
      <Screen kind="page" footer={<Button label="Done" onPress={() => router.back()} />}>
        <Card tone="safe" title={`You are now a trusted contact for ${data.name}`}>
          Their SOS alerts and the journeys they share with you will appear while this app is open.
        </Card>
      </Screen>
    );
  }
  return (
    <Screen kind="page">
      <Note>Did someone ask you to be their trusted contact? Type the code they gave you.</Note>
      <Field
        label="Code"
        hint="8 letters and numbers, such as ABCD-2345."
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={20}
      />
      <FormError error={error} />
      <Button label="Connect" disabled={!code.trim()} busy={isPending} onPress={() => mutate(code)} />
    </Screen>
  );
}
