import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chips } from '@/components/Chips';
import { FindMe, useFindMe } from '@/components/FindMe';
import { Icon } from '@/components/Icon';
import { around, MapBox, toCoordinate } from '@/components/LiveMap';
import { LoadError } from '@/components/LoadError';
import { Loading } from '@/components/Loading';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { SectionTitle } from '@/components/SectionTitle';
import { categories, useDeleteReport, useFlagReport, useReports, type Category, type Report } from '@/features/reports';
import { errorMessage } from '@/lib/api';
import { away, metresBetween } from '@/lib/distance';
import { dayAndClock } from '@/lib/time';
import { colors, radius } from '@/theme';

/** About 3 km across, so the streets around her are visible. */
const AREA_DEGREES = 0.03;

const filters = [{ key: 'ALL', label: 'All' }, ...categories] as const;

const about = (key: Category) => categories.find((category) => category.key === key) ?? categories[0];

export default function Community() {
  const finder = useFindMe();
  const { reading } = finder;
  const { data, error, isFetching, refetch } = useReports(reading);
  const [filter, setFilter] = useState<(typeof filters)[number]['key']>('ALL');
  const reports = data?.reports.filter(({ category }) => filter === 'ALL' || category === filter);

  return (
    <Screen title="Community" subtitle="A supportive space to look out for one another.">
      <Button label="Report a problem" icon="plus" onPress={() => router.push('/report')} />

      {reading ? (
        <MapBox>
          <MapView
            style={StyleSheet.absoluteFill}
            initialRegion={around(reading, AREA_DEGREES)}
            showsUserLocation
            toolbarEnabled={false}
          >
            {reports?.map((report) => (
              <Marker
                key={report.id}
                coordinate={toCoordinate(report)}
                title={about(report.category).label}
                description={dayAndClock(report.createdAt)}
                pinColor={colors.warm}
              />
            ))}
          </MapView>
        </MapBox>
      ) : null}
      <FindMe finder={finder} />

      {reading ? (
        <>
          <SectionTitle>Safety reports near you</SectionTitle>
          <Chips options={filters} selected={filter} onSelect={setFilter} />
          {error ? (
            <LoadError
              title={data ? 'These reports may be out of date' : "The reports didn't load"}
              error={error}
              onRetry={refetch}
              retrying={isFetching}
            />
          ) : null}
          {!data && !error ? <Loading label="Loading reports…" /> : null}
          {reports?.length === 0 ? (
            <Card title={filter === 'ALL' ? 'No reports here yet' : 'No reports of this type here yet'}>
              This does not mean the area is safe.
            </Card>
          ) : null}
          {reports?.map((report) => (
            <ReportCard key={report.id} report={report} distance={away(metresBetween(reading, report))} />
          ))}
        </>
      ) : (
        <Card title="Reports near you">Use your location to see what others have reported nearby.</Card>
      )}

      <Note>Reports come from other users. Nobody has checked them, and the police don’t see them.</Note>
    </Screen>
  );
}

function ReportCard({ report, distance }: { report: Report; distance: string }) {
  const { label, icon } = about(report.category);
  const flag = useFlagReport(report.id);
  const remove = useDeleteReport(report.id);
  const failed = { onError: (error: unknown) => Alert.alert("This didn't work", errorMessage(error)) };

  const askToFlag = () =>
    Alert.alert('Flag this report?', 'Flag it if it is false, or shows who someone is. Three flags hide a report.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Flag it', onPress: () => flag.mutate(undefined, failed) },
    ]);
  const askToDelete = () =>
    Alert.alert('Delete your report?', 'Other people will no longer see it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(undefined, failed) },
    ]);

  return (
    <View style={styles.report}>
      <View style={styles.top}>
        <View style={styles.icon}>
          <Icon name={icon} color="warm" />
        </View>
        <View style={styles.words}>
          <AppText variant="label">{label}</AppText>
          <AppText variant="small" color="textMuted">
            {`${dayAndClock(report.createdAt)}, ${distance}`}
          </AppText>
        </View>
      </View>
      {report.note ? <AppText variant="small">{report.note}</AppText> : null}
      {report.mine ? (
        <Button
          label="Delete my report"
          icon="trash-2"
          variant="secondary"
          busy={remove.isPending}
          onPress={askToDelete}
        />
      ) : report.flagged ? (
        <AppText variant="small" color="textMuted">
          You flagged this report.
        </AppText>
      ) : (
        <Button label="Flag as wrong" icon="flag" variant="secondary" busy={flag.isPending} onPress={askToFlag} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  report: {
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  icon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.warmSoft,
  },
  words: { flex: 1 },
});
