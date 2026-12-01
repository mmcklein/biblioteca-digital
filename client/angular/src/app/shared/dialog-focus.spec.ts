import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DialogFocus } from './dialog-focus';

@Component({imports:[DialogFocus],template:`
 <div (click)="backdrop()"><section appDialogFocus>
  <h3>Material</h3><input type="file"><button type="button">Guardar</button>
 </section></div>`})
class DialogTest {
 calls = 0;
 backdrop() { this.calls++; return false; }
}
describe('DialogFocus: acciones nativas dentro del diálogo',()=>{
 it('no permite que el fondo cancele el selector ni los botones',()=>{
  const fixture=TestBed.createComponent(DialogTest);fixture.detectChanges();
  for(const selector of ['input','button']) {
   const event=new MouseEvent('click',{bubbles:true,cancelable:true});
   fixture.nativeElement.querySelector(selector).dispatchEvent(event);
   expect(event.defaultPrevented).toBe(false);
  }
  expect(fixture.componentInstance.calls).toBe(0);
 });
});
