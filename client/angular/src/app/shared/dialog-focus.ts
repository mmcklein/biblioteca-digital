import { AfterViewInit, Directive, ElementRef, HostListener, OnDestroy, inject } from '@angular/core';
@Directive({ selector: '[appDialogFocus]' })
export class DialogFocus implements AfterViewInit, OnDestroy {
  private readonly element: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private previous: HTMLElement | null = null;
  private controls(): HTMLElement[] {
    return Array.from(this.element.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]')).filter(el => el.getClientRects().length > 0);
  }
  ngAfterViewInit(): void {
    this.previous = this.element.ownerDocument.activeElement as HTMLElement;
    this.element.setAttribute('role', 'dialog'); this.element.setAttribute('aria-modal', 'true');
    const heading = this.element.querySelector('h2,h3');
    if (heading) this.element.setAttribute('aria-label', heading.textContent ?? 'Diálogo');
    this.controls()[0]?.focus();
  }
  @HostListener('keydown', ['$event']) onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      const close = this.element.querySelector<HTMLButtonElement>('header button');
      if (close && !close.disabled) { event.preventDefault(); close.click(); }
    }
    if (event.key !== 'Tab') return;
    const items = this.controls(), first = items[0], last = items.at(-1);
    if (!first) { event.preventDefault(); return; }
    const active = this.element.ownerDocument.activeElement;
    if (event.shiftKey && active === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  }
  // Do not let the backdrop's false return value cancel native actions such
  // as opening the file picker or submitting a form inside the dialog.
  @HostListener('click', ['$event']) onClick(event: MouseEvent): void {
    event.stopPropagation();
  }
  ngOnDestroy(): void { if (this.previous?.isConnected) this.previous.focus(); }
}
