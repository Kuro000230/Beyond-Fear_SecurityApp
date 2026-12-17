import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';
import { api } from '@/lib/api';
import { queryClient } from '@/lib/query';
import { useSession } from './session';

const contactShape = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  /** The user can leave a contact out of SOS alerts without deleting them. */
  receivesSos: z.boolean(),
  linked: z.boolean(),
});
export type Contact = z.infer<typeof contactShape>;

const contactsShape = z.object({
  contacts: z.array(contactShape),
  /** People who added this user as their trusted contact. */
  trustedBy: z.array(z.object({ id: z.string(), name: z.string() })),
});

const inviteShape = z.object({ code: z.string() });

const queryKey = ['contacts'];

const STORE_KEY = 'contacts';
const savedShape = z.object({ userId: z.string(), list: contactsShape });

const signedInId = () => {
  const session = useSession.getState();
  return session.status === 'signedIn' ? session.user.id : null;
};

async function fetchContacts() {
  const userId = signedInId();
  const list = await api('/contacts', contactsShape);
  // Kept on the phone so an SOS can still open the SMS and call people without internet.
  if (userId && userId === signedInId()) {
    await SecureStore.setItemAsync(STORE_KEY, JSON.stringify({ userId, list })).catch((error) => {
      console.warn('Could not keep the contacts on this phone', error);
    });
  }
  return list;
}

/** Shows the saved contacts straight away. The app still asks the server for the newest list. */
export async function restoreContacts() {
  try {
    const saved = savedShape.parse(JSON.parse((await SecureStore.getItemAsync(STORE_KEY)) ?? 'null'));
    if (saved.userId !== signedInId() || queryClient.getQueryData(queryKey)) return;
    queryClient.setQueryData(queryKey, saved.list, { updatedAt: 1 });
  } catch {
    // Nothing usable is saved, so the list loads from the server as usual.
  }
}

useSession.subscribe(({ status }) => {
  if (status === 'signedOut') void SecureStore.deleteItemAsync(STORE_KEY).catch(() => {});
});

export const useContacts = (options?: { refetchInterval?: number | false }) =>
  useQuery({ queryKey, queryFn: fetchContacts, ...options });

/** Any change reloads the list, so the app always shows what the server saved. */
function useContactChange<Input, Output>(change: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: change, onSettled: () => client.invalidateQueries({ queryKey }) });
}

type Details = { name: string; phone: string };

export const useSetReceivesSos = (id: string) =>
  useContactChange((receivesSos: boolean) =>
    api(`/contacts/${id}`, contactShape, { method: 'PATCH', body: { receivesSos } }),
  );

export const useSaveContact = (id?: string) =>
  useContactChange((details: Details) =>
    id
      ? api(`/contacts/${id}`, contactShape, { method: 'PATCH', body: details })
      : api('/contacts', contactShape, { method: 'POST', body: details }),
  );

export const useDeleteContact = (id: string) =>
  useContactChange<void, unknown>(() => api(`/contacts/${id}`, z.unknown(), { method: 'DELETE' }));

export const useCreateInvite = (id: string) =>
  useContactChange<void, z.infer<typeof inviteShape>>(() =>
    api(`/contacts/${id}/invite`, inviteShape, { method: 'POST' }),
  );

export const useAcceptInvite = () =>
  useContactChange((code: string) =>
    api('/invites/accept', z.object({ name: z.string() }), { method: 'POST', body: { code } }),
  );
