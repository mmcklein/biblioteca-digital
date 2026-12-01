import { Injectable } from '@angular/core';
import type { ResourceFormat } from './resources';

export const FILE_FORMATS: Record<string, ResourceFormat> = {
  pdf: 'PDF', docx: 'DOCX', ppt: 'PPT', pptx: 'PPTX', epub: 'ePub',
  txt: 'TXT', odt: 'ODT', mp4: 'MP4', mp3: 'MP3', jpg: 'JPG', jpeg: 'JPG', png: 'PNG',
};
export const FILE_ACCEPT = Object.keys(FILE_FORMATS).map(ext => '.' + ext).join(',');
export const MAX_FILE_BYTES = 100 * 1024 * 1024;
export function validateMaterialFile(file: File): ResourceFormat {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const format = FILE_FORMATS[extension];
  if (!format) throw new Error('Formato no admitido. Selecciona PDF, DOCX, PPT, PPTX, EPUB, TXT, ODT, MP4, MP3, JPG o PNG.');
  if (!file.size) throw new Error('El archivo está vacío. Selecciona otro archivo.');
  if (file.size > MAX_FILE_BYTES) throw new Error('El archivo supera 100 MB. Selecciona uno más pequeño.');
  return format;
}

@Injectable({ providedIn: 'root' })
export class MaterialFilesService {
  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('El almacenamiento local no está disponible.')); return; }
      const request = indexedDB.open('bastidas-material-files', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('files');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('No se pudo abrir el almacenamiento de archivos.'));
      request.onblocked = () => reject(new Error('Cierra otras ventanas de la biblioteca e inténtalo otra vez.'));
    });
  }
  private async transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('files', mode);
      const request = action(tx.objectStore('files'));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onabort = tx.onerror = () => { db.close(); reject(new Error('No se pudo guardar o leer el archivo. Revisa el espacio disponible y los permisos del navegador.')); };
    });
  }
  async save(file: File): Promise<{ fileId: string; fileName: string; format: ResourceFormat }> {
    const format = validateMaterialFile(file);
    // Reject a mismatched signature for common binary formats (not an antivirus scan).
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const starts = (...signature: number[]) => signature.every((byte, i) => bytes[i] === byte);
    const valid = format === 'PDF' ? starts(37,80,68,70,45)
      : ['DOCX','PPTX','ePub','ODT'].includes(format) ? starts(80,75)
      : format === 'PNG' ? starts(137,80,78,71,13,10,26,10)
      : format === 'JPG' ? starts(255,216,255)
      : format === 'PPT' ? starts(208,207,17,224,161,177,26,225)
      : format === 'MP4' ? String.fromCharCode(...bytes.slice(4,8)) === 'ftyp' : true;
    if (!valid) throw new Error('El contenido no coincide con la extensión del archivo. Selecciona un archivo válido.');
    const fileId = crypto.randomUUID();
    await this.transaction('readwrite', store => store.put(file, fileId));
    return { fileId, fileName: file.name, format };
  }
  async get(id: string): Promise<Blob> {
    const file = await this.transaction('readonly', store => store.get(id));
    if (!(file instanceof Blob)) throw new Error('El archivo no está disponible en este equipo. Vuelve a adjuntarlo.');
    return file;
  }
  async remove(id: string): Promise<void> {
    await this.transaction('readwrite', store => store.delete(id));
  }
}
