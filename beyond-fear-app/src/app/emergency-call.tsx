import { AppText } from '@/components/AppText';
import type { IconName } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { call } from '@/lib/phone';

/**
 * Numbers in Myanmar, checked on 17 December 2026. Change them only after checking a source.
 * 199, 192 and 191: travel.gc.ca/destinations/myanmar, and 199 and 192 also on gov.uk.
 * 1566: the Ministry of Social Welfare, in The Star and Asia News Network, March 2026.
 */
const numbers: { name: string; phone: string; about: string; icon: IconName }[] = [
  { name: 'Police', phone: '199', about: 'Immediate danger', icon: 'shield' },
  { name: 'Ambulance', phone: '192', about: 'Someone is hurt or ill', icon: 'plus-square' },
  { name: 'Fire service', phone: '191', about: 'Fire and rescue', icon: 'truck' },
  { name: 'Women’s helpline', phone: '1566', about: 'Violence against women, 24 hours', icon: 'heart' },
];

export default function EmergencyCall() {
  return (
    <Screen kind="page" title="Emergency Call" subtitle="Choose who to call in Myanmar.">
      <Note>These are real numbers. Your phone app opens with the number ready, and you decide whether to call.</Note>
      {numbers.map(({ name, phone, about, icon }) => (
        <ListRow key={phone} icon={icon} title={name} detail={`${phone} · ${about}`} onPress={() => void call(phone)} />
      ))}
      <AppText variant="small" color="textMuted">
        Outside the big cities, these numbers may not work. If nobody answers, call someone you trust. Calling here does
        not alert your trusted contacts. Use SOS for that.
      </AppText>
    </Screen>
  );
}
