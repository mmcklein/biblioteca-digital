import { TestBed } from '@angular/core/testing';
import { CatalogService } from './catalog.service';
import { AuthService } from './auth/auth.service';
import { MaterialFilesService } from './material-files.service';
import { DEMO_RESOURCES } from './resources';
import { vi } from 'vitest';
describe('Guardar material con adjunto', () => {
  const files = { save: vi.fn(), remove: vi.fn().mockResolvedValue(undefined) };
  beforeEach(() => {
    localStorage.clear(); files.save.mockReset(); files.remove.mockClear();
    TestBed.configureTestingModule({ providers: [{ provide: MaterialFilesService, useValue: files }] });
  });
  it('rechaza cargas sin sesión o sin archivo', async () => {
    const catalog = TestBed.inject(CatalogService), auth = TestBed.inject(AuthService);
    await expect(catalog.saveMaterialWithFile(DEMO_RESOURCES[0], null)).rejects.toThrow(/Inicia sesión/);
    auth.loginAs(auth.users()[0]);
    await expect(catalog.saveMaterialWithFile(DEMO_RESOURCES[0], null)).rejects.toThrow(/Selecciona un archivo/);
    expect(files.save).not.toHaveBeenCalled();
  });
  it('no publica metadatos si falla el guardado del archivo', async () => {
    const catalog = TestBed.inject(CatalogService), auth = TestBed.inject(AuthService);
    auth.loginAs(auth.users()[0]); const count = catalog.resources().length;
    files.save.mockRejectedValue(new Error('Sin espacio'));
    await expect(catalog.saveMaterialWithFile(DEMO_RESOURCES[0], new File(['x'], 'libro.pdf'))).rejects.toThrow('Sin espacio');
    expect(catalog.resources().length).toBe(count);
  });
  it('usa el formato del archivo y persiste su identificador', async () => {
    const catalog = TestBed.inject(CatalogService), auth = TestBed.inject(AuthService);
    auth.loginAs(auth.users()[0]);
    files.save.mockResolvedValue({ fileId: 'archivo-1', fileName: 'libro.txt', format: 'TXT' });
    await catalog.saveMaterialWithFile(DEMO_RESOURCES[0], new File(['texto'], 'libro.txt'));
    expect(catalog.resources()[0].fileId).toBe('archivo-1');
    expect(catalog.resources()[0].format).toBe('TXT');
  });
  it('un docente no puede reemplazar el material de otro', async () => {
    const catalog = TestBed.inject(CatalogService), auth = TestBed.inject(AuthService);
    auth.loginAs(auth.users().find(user => user.username === 'prof.maria')!);
    await expect(catalog.saveMaterialWithFile(DEMO_RESOURCES[0], new File(['x'], 'libro.pdf'), 1)).rejects.toThrow(/propios/);
    expect(files.save).not.toHaveBeenCalled();
  });
});
