import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormError } from '@/components/FormError';
import { register } from '@/features/session';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const { mutate, isPending, error } = useMutation({ mutationFn: register });
  const complete = Boolean(name.trim() && email.trim() && phone.trim() && password);

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Your location is shared only when you start an SOS or a journey, and only with people you choose."
      other={{ question: 'Already have an account?', label: 'Sign in', href: '/login' }}
    >
      <Field
        label="Full name"
        hint="Your contacts see this name."
        value={name}
        onChangeText={setName}
        autoComplete="name"
        maxLength={60}
      />
      <Field
        label="Email address"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        keyboardType="email-address"
      />
      <Field
        label="Phone number"
        hint="Include your country code, starting with +."
        value={phone}
        onChangeText={setPhone}
        autoComplete="tel"
        keyboardType="phone-pad"
      />
      <Field
        label="Password"
        hint="At least 8 characters."
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        secureTextEntry
      />
      <FormError error={error} />
      <Button
        label="Create account"
        disabled={!complete}
        busy={isPending}
        onPress={() => mutate({ name, email, phone, password })}
      />
    </AuthScreen>
  );
}
