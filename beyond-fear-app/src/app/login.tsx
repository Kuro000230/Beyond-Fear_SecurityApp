import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormError } from '@/components/FormError';
import { login } from '@/features/session';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { mutate, isPending, error } = useMutation({ mutationFn: login });

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Sign in to reach your safety tools and trusted contacts."
      other={{ question: 'New to Beyond fear?', label: 'Create an account', href: '/register' }}
    >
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
        label="Password"
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="current-password"
        secureTextEntry
      />
      <FormError error={error} />
      <Button
        label="Sign in"
        disabled={!email.trim() || !password}
        busy={isPending}
        onPress={() => mutate({ email, password })}
      />
    </AuthScreen>
  );
}
