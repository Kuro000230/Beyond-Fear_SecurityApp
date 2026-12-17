import { useState } from 'react';
import { useSaveContact, type Contact } from '@/features/contacts';
import { Button } from './Button';
import { Field } from './Field';
import { FormError } from './FormError';

type Props = { contact?: Contact; onSaved: (contact: Contact) => void };

/** Adds a contact, or edits the one it is given. */
export function ContactForm({ contact, onSaved }: Props) {
  const [name, setName] = useState(contact?.name ?? '');
  const [phone, setPhone] = useState(contact?.phone ?? '');
  const { mutate, isPending, error } = useSaveContact(contact?.id);
  const changed = name.trim() !== (contact?.name ?? '') || phone.trim() !== (contact?.phone ?? '');

  return (
    <>
      <Field label="Name" value={name} onChangeText={setName} maxLength={60} />
      <Field
        label="Phone number"
        hint="Include the country code, starting with +."
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <FormError error={error} />
      <Button
        label={contact ? 'Save changes' : 'Add contact'}
        disabled={!name.trim() || !phone.trim() || !changed}
        busy={isPending}
        onPress={() => mutate({ name, phone }, { onSuccess: onSaved })}
      />
    </>
  );
}
