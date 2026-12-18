import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chips } from '@/components/Chips';
import { Field } from '@/components/Field';
import { FindMe, useFindMe } from '@/components/FindMe';
import { FormError } from '@/components/FormError';
import { around, MapBox, toCoordinate } from '@/components/LiveMap';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { SectionTitle } from '@/components/SectionTitle';
import { categories, useAddReport, type Category } from '@/features/reports';
import { colors } from '@/theme';

const MAX_NOTE = 300;

export default function NewReport() {
  const finder = useFindMe();
  const add = useAddReport();
  const [id] = useState(randomUUID);
  const [category, setCategory] = useState<Category | null>(null);
  const [note, setNote] = useState('');
  /** Set when she moves the pin, so she can report a place after she has left it. */
  const [moved, setMoved] = useState<{ lat: number; lng: number } | null>(null);
  const [tried, setTried] = useState(false);
  const place = moved ?? finder.reading;

  const send = () => {
    setTried(true);
    if (!category || !place) return;
    const { lat, lng } = place;
    add.mutate({ id, category, note: note.trim() || null, lat, lng }, { onSuccess: () => router.back() });
  };

  return (
    <Screen
      kind="page"
      title="Report a problem"
      subtitle="Help other people stay safe. Your name is never shown."
      footer={
        <>
          <FormError error={add.error} />
          <Button label="Add report" icon="check" busy={add.isPending} onPress={send} />
        </>
      }
    >
      <Note>In danger now? Use SOS, or call your local emergency number. A report does not send help.</Note>

      <SectionTitle>What is the problem?</SectionTitle>
      <Chips options={categories} selected={category} onSelect={setCategory} />
      {tried && !category ? <Card tone="danger">Choose what the problem is.</Card> : null}

      <SectionTitle>Where is it?</SectionTitle>
      {finder.reading && place ? (
        <>
          <MapBox>
            <MapView
              style={StyleSheet.absoluteFill}
              initialRegion={around(finder.reading)}
              onPress={({ nativeEvent: { coordinate } }) =>
                setMoved({ lat: coordinate.latitude, lng: coordinate.longitude })
              }
              toolbarEnabled={false}
            >
              <Marker coordinate={toCoordinate(place)} title="The problem is here" pinColor={colors.warm} />
            </MapView>
          </MapBox>
          <AppText variant="small" color="textMuted">
            {moved ? 'You moved the pin.' : 'The pin is where you are now.'} Tap the map to move it.
          </AppText>
        </>
      ) : null}
      <FindMe finder={finder} />
      {tried && !place ? <Card tone="danger">Use your location first, to show where the problem is.</Card> : null}

      <Field
        label="What happened? (optional)"
        hint="Don't write names, phone numbers, or anything that shows who you are."
        value={note}
        onChangeText={setNote}
        maxLength={MAX_NOTE}
        multiline
        style={styles.note}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { minHeight: 96, paddingVertical: 12, textAlignVertical: 'top' },
});
