import { useRouter } from 'expo-router';

import { EmptyState } from '../../../components/EmptyState';
import { FloatingAddButton } from '../../../components/FloatingAddButton';
import { Screen } from '../../../components/Screen';

export default function ReportesScreen() {
  const router = useRouter();
  const goToNew = () => router.navigate('/nuevo');

  return (
    <Screen>
      <EmptyState
        title="Aún no hay reportes"
        message="Cuando registres una incidencia, aparecerá aquí."
        actionLabel="Crear primer reporte"
        onAction={goToNew}
      />
      <FloatingAddButton onPress={goToNew} />
    </Screen>
  );
}
