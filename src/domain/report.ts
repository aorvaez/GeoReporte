// Tipos del dominio según docs/domain.md. No dependen de Supabase ni de React.

export const CATEGORIES = ['pothole', 'streetlight', 'dump', 'signage', 'water_leak'] as const;
export type Category = (typeof CATEGORIES)[number];

export const PRIORITIES = ['low', 'medium', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const STATUSES = ['pending', 'in_review', 'in_progress', 'resolved', 'rejected'] as const;
export type Status = (typeof STATUSES)[number];

/** Reporte tal como lo muestra la app. El autor nunca aparece: solo se indica si es propio. */
export type Report = {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: Status;
  latitude: number;
  longitude: number;
  accuracyM: number | null;
  address: string | null;
  temperatureC: number | null;
  weatherCode: number | null;
  photoPath: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  isMine: boolean;
};

/** Datos que el autor puede enviar al crear un reporte. */
export type NewReport = {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  latitude: number;
  longitude: number;
  accuracyM?: number | null;
  address?: string | null;
  temperatureC?: number | null;
  weatherCode?: number | null;
  photoPath?: string | null;
  createdAt: string;
};

/** Campos que el autor puede editar mientras el reporte esté Pendiente. */
export type ReportEdit = Partial<
  Pick<
    Report,
    | 'title'
    | 'description'
    | 'category'
    | 'priority'
    | 'latitude'
    | 'longitude'
    | 'accuracyM'
    | 'address'
    | 'temperatureC'
    | 'weatherCode'
    | 'photoPath'
  >
>;
