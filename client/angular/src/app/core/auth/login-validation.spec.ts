import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
describe('Acceso con contraseña', () => {
  beforeEach(() => { localStorage.clear(); TestBed.configureTestingModule({}); });
  it('comienza sin una sesión administrativa automática', () => {
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
  });
  it('rechaza contraseña incorrecta y acepta las credenciales locales', async () => {
    const auth = TestBed.inject(AuthService);
    expect(await auth.login('admin', 'incorrecta')).toBe(false);
    expect(await auth.login('admin', 'admin123')).toBe(true);
    auth.logout();
    expect(await auth.login('admin', 'incorrecta')).toBe(false);
    expect(auth.isAuthenticated()).toBe(false);
    expect(await auth.login('admin', 'admin123')).toBe(true);
    expect(localStorage.getItem('bastidas_credentials_v1')).not.toContain('admin123');
  });
  it('rechaza cuentas desactivadas aunque la contraseña sea correcta', async () => {
    const auth = TestBed.inject(AuthService);
    auth.toggleUserActive(1);
    expect(await auth.login('admin', 'admin123')).toBe(false);
  });
});
