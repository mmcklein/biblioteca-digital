import { MaterialFilesService } from './material-files.service';
import { AuthService } from './auth/auth.service';
import { isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import {
  CURRICULAR_AREAS,
  INITIAL_CURRICULAR_AREAS,
  type CurricularArea,
} from './curriculum';
import {
  DEMO_RESOURCES,
  isActivity,
  isDocument,
  isVideo,
  type DifficultyLevel,
  type LibraryResource,
  type ResourceFormat,
  type ResourceStatus,
} from './resources';

export interface CatalogFilters {
  q: string;
  area: string;
  grade: string;
  type: string;
  format: string;
}

export interface VideoFilters {
  q: string;
  area: string;
  grade: string;
}

export interface ActivityFilters {
  q: string;
  area: string;
  grade: string;
  difficulty: string;
}

export interface AuditLog {
  id: number;
  timestamp: string;
  action: string;
  user: string;
  details: string;
}

export const EMPTY_FILTERS: CatalogFilters = {
  q: '',
  area: '',
  grade: '',
  type: '',
  format: '',
};

export const EMPTY_VIDEO_FILTERS: VideoFilters = {
  q: '',
  area: '',
  grade: '',
};

export const EMPTY_ACTIVITY_FILTERS: ActivityFilters = {
  q: '',
  area: '',
  grade: '',
  difficulty: '',
};

const RESOURCES_KEY = 'bastidas_catalog_resources';
const AREAS_KEY = 'bastidas_curricular_areas';
const AUDIT_KEY = 'bastidas_audit_logs';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly files = inject(MaterialFilesService);
  private readonly auth = inject(AuthService);

  async saveMaterialWithFile(data: Omit<LibraryResource, 'id'>, file: File | null, id?: number): Promise<void> {
    const user = this.auth.currentUser();
    if (!user || (!this.auth.isAdmin() && !this.auth.isDocente())) throw new Error('Inicia sesión como docente o administrador.');
    const previous = id === undefined ? undefined : this.byId(id);
    if (id !== undefined && !previous) throw new Error('El material ya no existe.');
    if (previous && !this.auth.isAdmin() && previous.creatorUsername !== user.username) throw new Error('Solo puedes editar tus propios materiales.');
    if (data.title.trim().length < 3 || data.title.length > 180) throw new Error('El título debe tener entre 3 y 180 caracteres.');
    if (!data.description.trim() || data.description.length > 3000) throw new Error('Escribe una descripción de hasta 3000 caracteres.');
    if (!this.areas().some(area => area.id === Number(data.areaId)) || ![1,2,3,4,5].includes(Number(data.grade))) throw new Error('Selecciona un área y grado válidos.');
    if (!file && !previous?.fileId) throw new Error('Selecciona un archivo para guardar el material.');
    const attachment = file ? await this.files.save(file) : { fileId: previous!.fileId, fileName: previous!.fileName, format: previous!.format };
    try {
      const payload = { ...data, title: data.title.trim(), description: data.description.trim(), ...attachment };
      if (id !== undefined) {
        if (this.auth.isAdmin()) this.updateResource(id, payload, user.name);
        else this.updateTeacherResource(id, payload, user);
      } else {
        if (this.auth.isAdmin()) this.createResource({ ...payload, creatorUsername: user.username }, user.name);
        else this.createTeacherResource(payload, user);
      }
    } catch (error) {
      if (file && attachment.fileId) await this.files.remove(attachment.fileId).catch(() => {});
      throw error;
    }
    if (file && previous?.fileId) await this.files.remove(previous.fileId).catch(() => {});
  }

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly resourcesState = signal<LibraryResource[]>(this.loadResources());
  private readonly areasState = signal<CurricularArea[]>(this.loadAreas());
  private readonly auditLogsState = signal<AuditLog[]>(this.loadAuditLogs());

  readonly resources = computed(() => this.resourcesState());
  readonly areas = computed(() => this.areasState());
  readonly auditLogs = computed(() => this.auditLogsState());

  // --- Métodos de Consulta Pública (solo recursos publicados) ---

  documents(): LibraryResource[] {
    return this.resourcesState().filter((r) => isDocument(r) && r.status === 'publicado');
  }

  featuredDocuments(): LibraryResource[] {
    return this.documents().filter((resource) => resource.featured);
  }

  countByArea(areaId: number): number {
    return this.documents().filter((resource) => resource.areaId === areaId).length;
  }

  countByGrade(grade: number): number {
    return this.documents().filter((resource) => resource.grade === grade).length;
  }

  filterDocuments(filters: CatalogFilters): LibraryResource[] {
    const query = filters.q.trim().toLowerCase();

    return this.documents().filter((resource) => {
      const haystack = [resource.title, resource.description, resource.author, resource.type, resource.format].join(
        ' ',
      ).toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const matchesArea = !filters.area || String(resource.areaId) === filters.area;
      const matchesGrade = !filters.grade || String(resource.grade) === filters.grade;
      const matchesType = !filters.type || resource.type === filters.type;
      const matchesFormat = !filters.format || resource.format === filters.format;
      return matchesQuery && matchesArea && matchesGrade && matchesType && matchesFormat;
    });
  }

  videos(): LibraryResource[] {
    return this.resourcesState().filter((r) => isVideo(r) && r.status === 'publicado');
  }

  filterVideos(filters: VideoFilters): LibraryResource[] {
    const query = filters.q.trim().toLowerCase();

    return this.videos().filter((resource) => {
      const haystack = [
        resource.title,
        resource.description,
        resource.author,
        ...(resource.topics ?? []),
      ].join(' ').toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const matchesArea = !filters.area || String(resource.areaId) === filters.area;
      const matchesGrade = !filters.grade || String(resource.grade) === filters.grade;
      return matchesQuery && matchesArea && matchesGrade;
    });
  }

  activities(): LibraryResource[] {
    return this.resourcesState().filter((r) => isActivity(r) && r.status === 'publicado');
  }

  filterActivities(filters: ActivityFilters): LibraryResource[] {
    const query = filters.q.trim().toLowerCase();

    return this.activities().filter((resource) => {
      const haystack = [
        resource.title,
        resource.description,
        resource.author,
        resource.difficulty ?? '',
        ...(resource.steps ?? []),
      ].join(' ').toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const matchesArea = !filters.area || String(resource.areaId) === filters.area;
      const matchesGrade = !filters.grade || String(resource.grade) === filters.grade;
      const matchesDifficulty = !filters.difficulty || resource.difficulty === (filters.difficulty as DifficultyLevel);
      return matchesQuery && matchesArea && matchesGrade && matchesDifficulty;
    });
  }

  byId(id: number): LibraryResource | undefined {
    return this.resourcesState().find((resource) => resource.id === id);
  }

  // --- Operaciones de Administración (Control Total por Administrador) ---

  allResourcesList(): LibraryResource[] {
    return this.resourcesState();
  }

  createResource(data: Omit<LibraryResource, 'id'>, performedBy = 'Administrador'): LibraryResource {
    const nextId = this.resourcesState().reduce((max, r) => Math.max(max, r.id), 0) + 1;
    const now = new Date().toISOString().split('T')[0];

    const newResource: LibraryResource = {
      ...data,
      id: nextId,
      status: data.status ?? 'publicado',
      createdAt: data.createdAt ?? now,
      createdBy: data.createdBy ?? performedBy,
    };

    const updated = [newResource, ...this.resourcesState()];
    this.saveResources(updated);
    this.recordAudit('Creación de material', performedBy, `Registrado "${newResource.title}" (${newResource.type})`);
    return newResource;
  }

  updateResource(id: number, changes: Partial<Omit<LibraryResource, 'id'>>, performedBy = 'Administrador'): void {
    const updated = this.resourcesState().map((item) => {
      if (item.id === id) {
        return { ...item, ...changes };
      }
      return item;
    });
    this.saveResources(updated);
    this.recordAudit('Modificación de material', performedBy, `Actualizado ID ${id}`);
  }

  setResourceStatus(id: number, status: ResourceStatus, performedBy = 'Administrador'): void {
    const target = this.byId(id);
    this.updateResource(id, { status }, performedBy);
    this.recordAudit(
      status === 'publicado' ? 'Publicación de material' : 'Retiro de material',
      performedBy,
      `${status === 'publicado' ? 'Publicado' : 'Retirado'} "${target?.title ?? id}"`,
    );
  }

  deleteResource(id: number, performedBy = 'Administrador'): void {
    const target = this.byId(id);
    const updated = this.resourcesState().filter((r) => r.id !== id);
    this.saveResources(updated);
    if (target?.fileId) void this.files.remove(target.fileId).catch(() => {});
    this.recordAudit('Eliminación de material', performedBy, `Eliminado "${target?.title ?? id}"`);
  }

  // --- Operaciones del Docente (Control Estricto de Propiedad) ---

  teacherResources(username: string): LibraryResource[] {
    return this.resourcesState().filter((r) => r.creatorUsername === username);
  }

  createTeacherResource(
    data: Omit<LibraryResource, 'id'>,
    teacher: { username: string; name: string },
  ): LibraryResource {
    const nextId = this.resourcesState().reduce((max, r) => Math.max(max, r.id), 0) + 1;
    const now = new Date().toISOString().split('T')[0];

    const newResource: LibraryResource = {
      ...data,
      id: nextId,
      author: teacher.name,
      createdBy: teacher.name,
      creatorUsername: teacher.username,
      status: data.status ?? 'publicado',
      createdAt: data.createdAt ?? now,
    };

    const updated = [newResource, ...this.resourcesState()];
    this.saveResources(updated);
    this.recordAudit('Material docente subido', teacher.name, `Subido "${newResource.title}" (${newResource.type})`);
    return newResource;
  }

  updateTeacherResource(
    id: number,
    changes: Partial<Omit<LibraryResource, 'id' | 'creatorUsername'>>,
    teacher: { username: string; name: string },
  ): void {
    const target = this.byId(id);
    if (!target) {
      throw new Error('El material especificado no existe.');
    }
    if (target.creatorUsername !== teacher.username) {
      throw new Error('Permiso denegado: Un docente no puede modificar materiales de otros docentes.');
    }

    const updated = this.resourcesState().map((item) => {
      if (item.id === id) {
        return { ...item, ...changes };
      }
      return item;
    });
    this.saveResources(updated);
    this.recordAudit('Material docente modificado', teacher.name, `Actualizado "${target.title}"`);
  }

  setTeacherResourceStatus(
    id: number,
    status: ResourceStatus,
    teacher: { username: string; name: string },
  ): void {
    this.updateTeacherResource(id, { status }, teacher);
    this.recordAudit(
      status === 'publicado' ? 'Material publicado' : 'Material retirado',
      teacher.name,
      `Docente ${status === 'publicado' ? 'publicó' : 'retiró'} material ID ${id}`,
    );
  }

  deleteTeacherResource(id: number, teacher: { username: string; name: string }): void {
    const target = this.byId(id);
    if (!target) {
      throw new Error('El material especificado no existe.');
    }
    if (target.creatorUsername !== teacher.username) {
      throw new Error('Permiso denegado: Un docente no puede eliminar materiales de otros docentes.');
    }

    const updated = this.resourcesState().filter((r) => r.id !== id);
    this.saveResources(updated);
    if (target.fileId) void this.files.remove(target.fileId).catch(() => {});
    this.recordAudit('Material docente eliminado', teacher.name, `Eliminado "${target.title}"`);
  }

  replaceTeacherFile(
    id: number,
    fileName: string,
    format: ResourceFormat,
    teacher: { username: string; name: string },
  ): void {
    this.updateTeacherResource(id, { fileName, format }, teacher);
    this.recordAudit('Archivo reemplazado', teacher.name, `Reemplazado archivo de "${id}" por "${fileName}"`);
  }

  assignTeacherActivity(
    id: number,
    assignedGrades: number[],
    teacher: { username: string; name: string },
  ): void {
    this.updateTeacherResource(id, { assignedGrades }, teacher);
    this.recordAudit(
      'Actividad asignada',
      teacher.name,
      `Actividad ID ${id} asignada a los grados: ${assignedGrades.join(', ')}`,
    );
  }

  // Administración de Áreas Curriculares
  updateArea(id: number, changes: Partial<CurricularArea>, performedBy = 'Administrador'): void {
    const updated = this.areasState().map((area) => {
      if (area.id === id) {
        return { ...area, ...changes };
      }
      return area;
    });
    this.saveAreas(updated);
    this.recordAudit('Modificación de área curricular', performedBy, `Área ID ${id} modificada`);
  }

  // Registro de Auditoría / Operaciones
  recordAudit(action: string, user: string, details: string): void {
    const nextId = this.auditLogsState().reduce((max, log) => Math.max(max, log.id), 0) + 1;
    const now = new Date();
    const timeStr = `${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const newLog: AuditLog = {
      id: nextId,
      timestamp: timeStr,
      action,
      user,
      details,
    };

    const updated = [newLog, ...this.auditLogsState()].slice(0, 50); // Guarda los últimos 50 registros
    this.auditLogsState.set(updated);
    if (this.isBrowser) {
      try {
        localStorage.setItem(AUDIT_KEY, JSON.stringify(updated));
      } catch {
        // Ignorar
      }
    }
  }

  // Exportar respaldo JSON local para el Administrador
  exportBackupJson(): string {
    const data = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      institution: 'I.E. Micaela Bastidas Puyucahua',
      resources: this.resourcesState(),
      areas: this.areasState(),
      auditLogs: this.auditLogsState(),
    };
    this.recordAudit('Copia de respaldo', 'Administrador', 'Generado archivo de respaldo offline');
    return JSON.stringify(data, null, 2);
  }

  private saveResources(list: LibraryResource[]): void {
    if (this.isBrowser) {
      try { localStorage.setItem(RESOURCES_KEY, JSON.stringify(list)); }
      catch { throw new Error('No se pudo guardar el catálogo. Revisa el espacio disponible.'); }
    }
    this.resourcesState.set(list);
  }

  private saveAreas(list: CurricularArea[]): void {
    this.areasState.set(list);
    if (this.isBrowser) {
      try {
        localStorage.setItem(AREAS_KEY, JSON.stringify(list));
      } catch {
        // Ignorar
      }
    }
  }

  private loadResources(): LibraryResource[] {
    if (this.isBrowser) {
      try {
        const raw = localStorage.getItem(RESOURCES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed;
          }
        }
      } catch {
        // Ignorar
      }
    }
    return DEMO_RESOURCES;
  }

  private loadAreas(): CurricularArea[] {
    if (this.isBrowser) {
      try {
        const raw = localStorage.getItem(AREAS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {
        // Ignorar
      }
    }
    return INITIAL_CURRICULAR_AREAS;
  }

  private loadAuditLogs(): AuditLog[] {
    if (this.isBrowser) {
      try {
        const raw = localStorage.getItem(AUDIT_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed;
          }
        }
      } catch {
        // Ignorar
      }
    }
    return [
      {
        id: 1,
        timestamp: '2026-03-01 08:30',
        action: 'Inicio de sistema',
        user: 'Administrador',
        details: 'Configuración inicial de la biblioteca digital offline',
      },
      {
        id: 2,
        timestamp: '2026-03-01 09:00',
        action: 'Carga de catálogo base',
        user: 'Administrador',
        details: 'Se integraron 28 materiales curriculares de secundaria',
      },
    ];
  }
}
