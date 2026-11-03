import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import emailjs from '@emailjs/browser';
import { SeoService } from '../../services/seo.service';
import { ContactComponent } from './contact.component';

describe('ContactComponent', () => {
  let component: ContactComponent;
  let fixture: ComponentFixture<ContactComponent>;
  let form: NgForm;
  let send: jasmine.Spy;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})), snapshot: {} } },
        { provide: SeoService, useValue: jasmine.createSpyObj('SeoService', ['updateSeo', 'setJsonLd']) }
      ]
    })
    .compileComponents();
    
    send = spyOn(emailjs, 'send').and.resolveTo({ status: 200, text: 'OK' });
    fixture = TestBed.createComponent(ContactComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
  });

  async function fill(email = 'kupac@example.com'): Promise<void> {
    component.contact = { name: ' Kupac ', email, phone: ' 0651234567 ', message: ' Molim ponudu za masku. ' };
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('rejects invalid email without contacting EmailJS', async () => {
    await fill('neispravan-email');
    await component.sendMessage(form);
    expect(send).not.toHaveBeenCalled();
    expect(form.controls['email'].touched).toBeTrue();
    expect(component.errorMessage).toContain('ispravnu email');
  });

  it('rejects whitespace-only messages', async () => {
    await fill();
    component.contact.message = '   ';
    fixture.detectChanges();
    await fixture.whenStable();
    await component.sendMessage(form);
    expect(send).not.toHaveBeenCalled();
  });

  it('resets the form only after the service accepts the request', async () => {
    await fill();
    await component.sendMessage(form);
    expect(send).toHaveBeenCalledOnceWith('service_gmail', 'template_8j5m935', {
      name: 'Kupac', email: 'kupac@example.com', phone: '0651234567', message: 'Molim ponudu za masku.'
    }, '_lXhY7X4MAMwrA-lj');
    expect(component.successMessage).toContain('upit je poslat');
    expect(component.contact.message).toBe('');
    expect(form.pristine).toBeTrue();
    expect(component.isSending).toBeFalse();
  });

  it('preserves the inquiry on failure and allows a retry', async () => {
    await fill();
    send.and.rejectWith({ status: 500, text: 'Service unavailable' });
    await component.sendMessage(form);
    expect(component.successMessage).toBe('');
    expect(component.errorMessage).toContain('Upit nije poslat');
    expect(component.contact.message).toContain('Molim ponudu');
    expect(component.isSending).toBeFalse();
    send.and.resolveTo({ status: 200, text: 'OK' });
    await component.sendMessage(form);
    expect(send).toHaveBeenCalledTimes(2);
    expect(component.errorMessage).toBe('');
    expect(component.successMessage).not.toBe('');
  });

  it('prevents duplicate sends while the first request is pending', async () => {
    await fill();
    let finish!: (value: { status: number; text: string }) => void;
    send.and.returnValue(new Promise(resolve => finish = resolve));
    const pending = component.sendMessage(form);
    expect(component.isSending).toBeTrue();
    expect(component.successMessage).toBe('');
    await component.sendMessage(form);
    expect(send).toHaveBeenCalledTimes(1);
    finish({ status: 200, text: 'OK' });
    await pending;
    expect(component.isSending).toBeFalse();
  });
});
