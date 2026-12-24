import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text } from 'react-native';

import { EmptyState } from '../../../components/EmptyState';
import { FloatingAddButton } from '../../../components/FloatingAddButton';
import { ReportCard } from '../../../components/ReportCard';
import { Screen } from '../../../components/Screen';
import { usePhotoUrls } from '../../../hooks/usePhotoUrls';
import { useReports } from '../../../hooks/useReports';
import { OfflineBanner } from '../../../components/OfflineBanner';
import { useSync } from '../../../context/sync';
import { colors, spacing, typography } from '../../../theme';

export default function ReportesScreen() {
  const router = useRouter();
  const {
    reports,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    refresh,
    reload,
    loadMore,
  } = useReports();
  const photoUrls = usePhotoUrls(reports.map((report) => report.photoPath));
  const { online } = useSync();

  const goToNew = () => router.navigate('/nuevo');

  if (isLoading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  return (
    <Screen>
      {!online ? <OfflineBanner /> : null}
      <FlatList
        data={reports}
        extraData={photoUrls}
        keyExtractor={(report) => report.id}
        contentContainerStyle={reports.length === 0 ? styles.emptyContainer : styles.list}
        renderItem={({ item }) => (
          <ReportCard
            report={item}
            photoUrl={item.localPhotoUri ?? (item.photoPath ? photoUrls[item.photoPath] : null)}
            onPress={() => router.push({ pathname: '/reporte/[id]', params: { id: item.id } })}
          />
        )}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          error ? (
            <EmptyState
              title="No pudimos cargar los reportes"
              message="Revisa tu conexión e intenta de nuevo."
              actionLabel="Reintentar"
              onAction={reload}
            />
          ) : (
            <EmptyState
              title="Aún no hay reportes"
              message="Cuando registres una incidencia, aparecerá aquí."
              actionLabel="Crear primer reporte"
              onAction={goToNew}
            />
          )
        }
        ListFooterComponent={
          isLoadingMore ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : error && reports.length > 0 ? (
            <Text style={styles.footerError}>{error}</Text>
          ) : null
        }
      />
      <FloatingAddButton onPress={goToNew} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
    paddingBottom: 96,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  loader: {
    marginVertical: spacing.xl,
  },
  footerError: {
    ...typography.meta,
    color: colors.danger,
    textAlign: 'center',
    marginVertical: spacing.md,
  },
});

