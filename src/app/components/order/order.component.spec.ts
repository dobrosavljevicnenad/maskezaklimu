import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgForm } from '@angular/forms';
import emailjs from '@emailjs/browser';
import { MaskaService } from '../../services/maska.service';
import { OrderComponent } from './order.component';
import { AnalyticsService } from '../../services/analytics.service';

describe('OrderComponent', () => {
  let component: OrderComponent;
  let fixture: ComponentFixture<OrderComponent>;
  let form: NgForm;
  let send: jasmine.Spy;
  let analytics: jasmine.SpyObj<AnalyticsService>;

  beforeEach(async () => {
    analytics = jasmine.createSpyObj('AnalyticsService', ['trackLead']);
    await TestBed.configureTestingModule({
      imports: [OrderComponent],
      providers: [{ provide: MaskaService, useValue: {
        getCartProducts: () => [{ naziv: 'Sitni listovi', velicina: 'M', cena: 13480, popust: 0, kolicina: 2, boja: 'Bela', slika: [{ url: 'assets/test.webp', alt: 'Maska' }] }],
        getTotalPrice: () => 26960
      } }, { provide: AnalyticsService, useValue: analytics }]
    })
    .compileComponents();
    
    send = spyOn(emailjs, 'send').and.resolveTo({ status: 200, text: 'OK' });
    fixture = TestBed.createComponent(OrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    component.order = { firstName: 'Kupac', lastName: 'Test', phone: '0651234567', address: 'Test adresa 1, Smederevo' };
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('rejects an empty cart even with completed customer details', async () => {
    component.cartProducts = [];
    await component.submitOrder(form);
    expect(send).not.toHaveBeenCalled();
    expect(component.orderSent).toBeFalse();
    expect(analytics.trackLead).not.toHaveBeenCalled();
  });

  it('preserves the cart and customer details on failure', async () => {
    send.and.rejectWith({ status: 500, text: 'Service unavailable' });
    await component.submitOrder(form);
    expect(component.orderSent).toBeFalse();
    expect(component.errorMessage).toContain('nije poslat');
    expect(analytics.trackLead).not.toHaveBeenCalled();
    expect(component.order.phone).toBe('0651234567');
    expect(component.cartProducts.length).toBe(1);
    expect(component.isSending).toBeFalse();
  });

  it('sends size and quantity and prevents resubmission of an accepted request', async () => {
    await component.submitOrder(form);
    const params = send.calls.mostRecent().args[2];
    expect(params.cartProducts[0].naziv).toContain('M');
    expect(params.cartProducts[0].kolicina).toBe(2);
    expect(params.totalPrice).toBe(26960);
    expect(component.orderSent).toBeTrue();
    await component.submitOrder(form);
    expect(send).toHaveBeenCalledTimes(1);
    expect(analytics.trackLead).toHaveBeenCalledOnceWith('order_request', 2);
  });

  it('prevents duplicate order requests while sending', async () => {
    let finish!: (value: { status: number; text: string }) => void;
    send.and.returnValue(new Promise(resolve => finish = resolve));
    const pending = component.submitOrder(form);
    await component.submitOrder(form);
    expect(send).toHaveBeenCalledTimes(1);
    expect(component.orderSent).toBeFalse();
    expect(analytics.trackLead).not.toHaveBeenCalled();
    finish({ status: 200, text: 'OK' });
    await pending;
    expect(component.orderSent).toBeTrue();
    expect(analytics.trackLead).toHaveBeenCalledOnceWith('order_request', 2);
  });
});
