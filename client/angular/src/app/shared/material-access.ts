import { Component, inject, input, signal, effect } from '@angular/core';
import { MaterialFilesService } from '../core/material-files.service';
import type { LibraryResource } from '../core/resources';
@Component({
  selector: 'app-material-access',
  styles: `:host { display:block; margin:.5rem 0; } button { background:#7a0c18; color:white; border:0; border-radius:8px; padding:10px 14px; cursor:pointer; } button:disabled { opacity:.65; } p { font-size:.9rem; }`,
  template: `
    @if (previewUrl()) {
      @if (resource().format === 'MP4') {
        <video controls preload="metadata" [src]="previewUrl()" style="width:100%;max-height:420px" aria-label="Video del material"></video>
      } @else if (resource().format === 'MP3') {
        <audio controls preload="metadata" [src]="previewUrl()" aria-label="Audio del material"></audio>
      } @else {
        <img [src]="previewUrl()" [alt]="resource().title" style="max-width:100%;max-height:420px" />
      }
    }
    @if (resource().fileId) {
      <button type="button" class="btn primary" [disabled]="busy()" (click)="download()">{{ busy() ? 'Preparando archivo…' : 'Descargar archivo' }}</button>
      <p>Archivo: {{ resource().fileName }}. Guardado en este equipo. Puedes abrirlo con una aplicación compatible después de descargarlo.</p>
    } @else { <p class="notice">Este material no tiene un archivo adjunto. Su ficha está disponible para consulta.</p> }
    @if (error()) { <p role="alert" class="form-error">{{ error() }}</p> }
  `,
})
export class MaterialAccess {
  readonly resource = input.required<LibraryResource>();
  private readonly files = inject(MaterialFilesService);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly previewUrl = signal('');
  constructor() {
    effect(onCleanup => {
      const resource = this.resource();
      let active = true, url = '';
      this.previewUrl.set('');
      if (resource.fileId && ['MP4', 'MP3', 'JPG', 'PNG'].includes(resource.format)) {
        void this.files.get(resource.fileId).then(file => {
          if (active) { url = URL.createObjectURL(file); this.previewUrl.set(url); }
        }).catch(() => { if (active) this.error.set('No se pudo cargar la vista previa. Intenta descargar el archivo.'); });
      }
      onCleanup(() => { active = false; if (url) URL.revokeObjectURL(url); });
    });
  }
  protected async download(): Promise<void> {
    const resource = this.resource();
    if (!resource.fileId || this.busy()) return;
    this.busy.set(true); this.error.set('');
    try {
      const file = await this.files.get(resource.fileId);
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url; link.download = resource.fileName ?? 'material';
      link.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) { this.error.set((error as Error).message); }
    finally { this.busy.set(false); }
  }
}
