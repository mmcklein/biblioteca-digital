import { Component, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-ayuda',
  imports: [RouterLink],
  templateUrl: './ayuda.html',
  styleUrl: './ayuda.scss',
})
export class Ayuda {
  private readonly document = inject(DOCUMENT);
  protected print(): void {
    const view = this.document.defaultView;
    if (!view) return;
    const closed = [...this.document.querySelectorAll<HTMLDetailsElement>('app-ayuda details:not([open])')];
    closed.forEach(item => item.open = true);
    view.addEventListener('afterprint', () => closed.forEach(item => item.open = false), { once: true });
    view.print();
  }
}
