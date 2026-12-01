import { Component, input, output, signal } from '@angular/core';
import { FILE_ACCEPT, validateMaterialFile } from '../core/material-files.service';
@Component({
  selector: 'app-material-picker',
  template: `
    <label class="file-picker">Archivo del material
      <input type="file" [accept]="accept" [disabled]="disabled()" (change)="select($event)" aria-describedby="file-help" />
    </label>
    <p id="file-help">Selecciona desde Documentos, Descargas u otra carpeta. PDF, DOCX, PPT, PPTX, EPUB, TXT, ODT, MP4, MP3, JPG y PNG. Máximo 100 MB.</p>
    @if (name()) { <p role="status">Seleccionado: {{ name() }}</p> }
    @if (error()) { <p role="alert" class="form-error">{{ error() }}</p> }
  `,
  styles: `:host { display:block; padding:1rem; border:1px dashed #7a0c18; border-radius:12px; } label { display:grid; gap:.6rem; font-weight:600; } p { margin:.5rem 0; } input { max-width:100%; }`,
})
export class MaterialPicker {
  readonly disabled = input(false);
  readonly selected = output<File | null>();
  protected readonly accept = FILE_ACCEPT;
  protected readonly error = signal('');
  protected readonly name = signal('');
  protected select(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.error.set(''); this.name.set(''); this.selected.emit(null);
    try {
      validateMaterialFile(file);
      this.name.set(`${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
      this.selected.emit(file);
    } catch (error) { input.value = ''; this.error.set((error as Error).message); }
  }
}
