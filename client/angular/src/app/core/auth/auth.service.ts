import { isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { INITIAL_USERS, type User, type UserRole } from '../user.model';

const STORAGE_KEY = 'bastidas_session_v2';
const USERS_STORAGE_KEY = 'bastidas_users_list';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // Lista de usuarios gestionables por el Administrador
  private readonly usersState = signal<User[]>(this.loadUsers());

  // Usuario autenticado actual.
  private readonly currentUserState = signal<User | null>(this.loadCurrentUser());

  readonly users = computed(() => this.usersState());
  readonly currentUser = computed(() => this.currentUserState());
  readonly currentRole = computed<UserRole | null>(() => this.currentUserState()?.role ?? null);

  readonly isAuthenticated = computed(() => this.currentUserState() !== null && this.currentUserState()!.active);
  readonly isAdmin = computed(() => this.isAuthenticated() && this.currentRole() === 'ADMINISTRADOR');
  readonly isDocente = computed(() => this.isAuthenticated() && this.currentRole() === 'DOCENTE');
  readonly isEstudiante = computed(() => this.isAuthenticated() && this.currentRole() === 'ESTUDIANTE');
  readonly isPadre = computed(() => this.isAuthenticated() && this.currentRole() === 'PADRE_FAMILIA');

  loginAs(user: User): boolean {
    if (!user.active) {
      return false;
    }
    this.currentUserState.set(user);
    if (this.isBrowser) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } catch {
        // Ignorar errores de almacenamiento local
      }
    }
    return true;
  }

  async login(username: string, password: string): Promise<boolean> {
    this.logout();
    const user = this.usersState().find(u => u.username === username.trim().toLowerCase() && u.active);
    if (!user || !password) return false;
    const key = 'bastidas_credentials_v1';
    const credentials = JSON.parse(localStorage.getItem(key) ?? '{}');
    let credential = credentials[user.username] as { salt: string; hash: string } | undefined;
    if (!credential) {
      // Bootstrap only known demonstration accounts, never arbitrary new users.
      const initial = INITIAL_USERS.find(u => u.username === user.username);
      const demoPassword = user.username === 'admin' ? 'admin123' : 'Biblioteca123';
      if (!initial || password !== demoPassword) return false;
      credential = await this.passwordHash(password);
      credentials[user.username] = credential;
      localStorage.setItem(key, JSON.stringify(credentials));
    }
    const supplied = await this.passwordHash(password, credential.salt);
    return supplied.hash === credential.hash && this.loginAs(user);
  }

  private async passwordHash(password: string, salt?: string): Promise<{ salt: string; hash: string }> {
    const saltBytes = salt ? Uint8Array.from(salt.match(/.{2}/g)!.map(value => parseInt(value, 16))) : crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: saltBytes, iterations: 210000, hash: 'SHA-256' }, key, 256);
    const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return { salt: hex(saltBytes), hash: hex(new Uint8Array(bits)) };
  }

  async createUserWithPassword(data: Parameters<AuthService['createUser']>[0], password: string): Promise<User> {
    if (!this.isAdmin()) throw new Error('Solo el administrador puede crear cuentas.');
    if (password.length < 8 || password.length > 128) throw new Error('La contraseña debe tener entre 8 y 128 caracteres.');
    if (!/^[a-z0-9._-]{3,40}$/i.test(data.username.trim()) || !data.name.trim()) throw new Error('Completa el nombre y usa un usuario de 3 a 40 letras, números, puntos o guiones.');
    const username = data.username.trim().toLowerCase();
    if (this.users().some(user => user.username === username)) throw new Error('El nombre de usuario ya existe.');
    const credential = await this.passwordHash(password);
    const key = 'bastidas_credentials_v1';
    const credentials = JSON.parse(localStorage.getItem(key) ?? '{}');
    credentials[username] = credential;
    localStorage.setItem(key, JSON.stringify(credentials));
    return this.createUser(data);
  }

  logout(): void {
    this.currentUserState.set(null);
    if (this.isBrowser) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignorar
      }
    }
  }

  // --- Operaciones de Administración de Usuarios ---

  createUser(data: {
    username: string;
    name: string;
    role: UserRole;
    email?: string;
    areaId?: number;
    grade?: number;
  }): User {
    const trimmedUsername = data.username.trim().toLowerCase();
    const existing = this.usersState().find((u) => u.username.toLowerCase() === trimmedUsername);
    if (existing) {
      throw new Error(`El nombre de usuario "${data.username}" ya está registrado.`);
    }

    const nextId = this.usersState().reduce((max, u) => Math.max(max, u.id), 0) + 1;
    const now = new Date().toISOString().split('T')[0];

    const newUser: User = {
      id: nextId,
      username: trimmedUsername,
      name: data.name.trim(),
      role: data.role,
      active: true,
      email: data.email?.trim() || undefined,
      areaId: data.areaId,
      grade: data.grade,
      createdAt: now,
    };

    const updated = [...this.usersState(), newUser];
    this.saveUsers(updated);
    return newUser;
  }

  updateUser(id: number, changes: Partial<Omit<User, 'id' | 'createdAt'>>): void {
    const updated = this.usersState().map((user) => {
      if (user.id === id) {
        return { ...user, ...changes };
      }
      return user;
    });
    this.saveUsers(updated);

    // Si se modificó el usuario actualmente autenticado, actualizarlo
    if (this.currentUserState()?.id === id) {
      const activeUser = updated.find((u) => u.id === id) ?? null;
      this.currentUserState.set(activeUser);
      if (this.isBrowser && activeUser) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(activeUser));
      }
    }
  }

  toggleUserActive(id: number): void {
    const user = this.usersState().find((u) => u.id === id);
    if (!user) return;
    this.updateUser(id, { active: !user.active });
  }

  assignRole(id: number, newRole: UserRole): void {
    this.updateUser(id, { role: newRole });
  }

  deleteUser(id: number): void {
    // Evitar eliminar al último administrador
    const userToDelete = this.usersState().find((u) => u.id === id);
    if (userToDelete?.role === 'ADMINISTRADOR') {
      const adminCount = this.usersState().filter((u) => u.role === 'ADMINISTRADOR').length;
      if (adminCount <= 1) {
        throw new Error('No es posible eliminar al único administrador del sistema.');
      }
    }

    const updated = this.usersState().filter((u) => u.id !== id);
    this.saveUsers(updated);

    if (this.currentUserState()?.id === id) {
      this.logout();
    }
  }

  private saveUsers(list: User[]): void {
    this.usersState.set(list);
    if (this.isBrowser) {
      try {
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Ignorar
      }
    }
  }

  private loadUsers(): User[] {
    if (this.isBrowser) {
      try {
        const raw = localStorage.getItem(USERS_STORAGE_KEY);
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
    return INITIAL_USERS;
  }

  private loadCurrentUser(): User | null {
    if (this.isBrowser) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return this.usersState().find(user => user.id === parsed.id && user.username === parsed.username && user.active) ?? null;
          }
        }
      } catch {
        // Ignorar
      }
    }
    // La sesión comienza cerrada.
    return null;
  }
}

