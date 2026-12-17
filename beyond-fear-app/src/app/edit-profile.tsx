import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormError } from '@/components/FormError';
import { Screen } from '@/components/Screen';
import { updateProfile, useUser } from '@/features/session';

export default function EditProfile() {
  const user = useUser();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const { mutate, isPending, error } = useMutation({ mutationFn: updateProfile, onSuccess: () => router.back() });

  return (
    <Screen kind="page">
      <Field label="Your name" hint="Your contacts see this name." value={name} onChangeText={setName} maxLength={60} />
      <Field
        label="Phone number"
        hint="Include your country code, starting with +."
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <FormError error={error} />
      <Button
        label="Save changes"
        disabled={!name.trim() || !phone.trim()}
        busy={isPending}
        onPress={() => mutate({ name, phone })}
      />
    </Screen>
  );
}
