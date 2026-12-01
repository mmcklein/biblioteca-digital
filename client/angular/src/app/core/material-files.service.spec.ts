import { validateMaterialFile, MAX_FILE_BYTES } from './material-files.service';
describe('Validación de archivos', () => {
  it('admite extensiones en mayúsculas y los formatos nuevos', () => {
    expect(validateMaterialFile(new File(['contenido'], 'LIBRO.PDF'))).toBe('PDF');
    expect(validateMaterialFile(new File(['contenido'], 'clase.pptx'))).toBe('PPTX');
    expect(validateMaterialFile(new File(['contenido'], 'lectura.epub'))).toBe('ePub');
  });
  it('rechaza archivos vacíos, ejecutables y archivos demasiado grandes', () => {
    expect(() => validateMaterialFile(new File([], 'vacio.pdf'))).toThrow(/vacío/);
    expect(() => validateMaterialFile(new File(['x'], 'libro.pdf.exe'))).toThrow(/Formato/);
    expect(() => validateMaterialFile({ name: 'grande.pdf', size: MAX_FILE_BYTES + 1 } as File)).toThrow(/100 MB/);
  });
});
