import { DOCUMENT } from '@angular/common';
import { NgZone, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let browser: Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
  let previousLayer: unknown[] | undefined;
  let previousGtag: typeof browser.gtag;
  let previousUrl: string;
  let fixture: HTMLElement;
  let preventedBeforeTestCleanup = false;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'browser' }] });
    service = TestBed.inject(AnalyticsService);
    browser = TestBed.inject(DOCUMENT).defaultView as typeof browser;
    previousLayer = browser.dataLayer;
    previousGtag = browser.gtag;
    previousUrl = browser.location.href;
    browser.dataLayer = [];
    browser.gtag = undefined;
    fixture = document.createElement('div');
    fixture.addEventListener('click', event => {
      preventedBeforeTestCleanup = event.defaultPrevented;
      // Unit tests inspect the tracking listener, then suppress the real browser dialer.
      event.preventDefault();
    });
    document.body.appendChild(fixture);
  });

  afterEach(() => {
    service.ngOnDestroy();
    browser.history.replaceState(null, '', previousUrl);
    browser.dataLayer = previousLayer;
    browser.gtag = previousGtag;
    fixture.remove();
  });

  function events(): Record<string, unknown>[] {
    return (browser.dataLayer || []).map(entry => {
      const command = entry as { 0: string; 1: string; 2: Record<string, unknown> };
      return { event: command[1], ...command[2] };
    });
  }

  it('tracks clicks on nested SVG content once and leaves dialing unblocked', () => {
    fixture.innerHTML = '<div class="call-dock"><a href="tel:+381659775995"><svg><path d="M0 0" /></svg></a></div>';
    service.startPhoneTracking();
    service.startPhoneTracking();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    fixture.querySelector('path')!.dispatchEvent(click);
    expect(browser.dataLayer!.length).toBe(1);
    expect(events()[0]).toEqual(jasmine.objectContaining({ event: 'phone_click', phone_location: 'floating_call' }));
    expect(preventedBeforeTestCleanup).toBeFalse();
  });

  it('distinguishes the header, footer, product and contact links, including dynamically added links', () => {
    service.startPhoneTracking();
    for (const [tag, location] of [['app-header', 'header'], ['app-footer', 'footer'], ['app-maska-detail', 'product'], ['app-contact', 'contact']]) {
      fixture.innerHTML = `<${tag}><a href="tel:+381659775995"><span>Pozovi</span></a></${tag}>`;
      fixture.querySelector('span')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(events()[browser.dataLayer!.length - 1]).toEqual(jasmine.objectContaining({ phone_location: location }));
    }
    expect(browser.dataLayer!.length).toBe(4);
  });

  it('ignores ordinary links and non-primary mouse buttons', () => {
    fixture.innerHTML = '<a href="/kontakt">Kontakt</a><a href="tel:+381659775995">Pozovi</a>';
    service.startPhoneTracking();
    fixture.querySelector('a')!.addEventListener('click', event => event.preventDefault());
    fixture.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    fixture.querySelectorAll('a')[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 1 }));
    expect(browser.dataLayer).toEqual([]);
  });

  it('keeps pathname but excludes query, fragment, form content and customer details', () => {
    browser.history.replaceState(null, '', '/kontakt?email=private@example.com&phone=061234567#private-message');
    service.trackLead('custom_quote');
    const payload = events()[0];
    expect(payload).toEqual(jasmine.objectContaining({ event: 'generate_lead', lead_type: 'custom_quote', form_id: 'contact', page_path: '/kontakt', page_location: browser.location.origin + '/kontakt' }));
    expect(JSON.stringify(payload)).not.toMatch(/private|061234567|email|phone=/);
  });

  it('separates order requests from purchases and resets unrelated fields between events', () => {
    service.trackLead('order_request', 3);
    fixture.innerHTML = '<a href="tel:+381659775995">Pozovi</a>';
    service.startPhoneTracking();
    fixture.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(events()[0]).toEqual(jasmine.objectContaining({ event: 'generate_lead', lead_type: 'order_request', form_id: 'order', item_count: 3, phone_location: 'none' }));
    expect(events()[1]).toEqual(jasmine.objectContaining({ event: 'phone_click', lead_type: 'none', form_id: 'none', item_count: 0 }));
    expect(JSON.stringify(browser.dataLayer)).not.toContain('purchase');
  });

  it('queues events if the Google tag has not loaded and preserves its existing queue', () => {
    browser.dataLayer = undefined;
    service.trackLead('contact');
    const queue = browser.dataLayer;
    service.trackLead('custom_quote');
    expect(browser.dataLayer).toBe(queue);
    expect(browser.dataLayer!.length).toBe(2);
  });

  it('uses the existing Google tag command function without replacing it', () => {
    const gtag = jasmine.createSpy('gtag');
    browser.gtag = gtag;
    service.trackLead('contact');
    expect(browser.gtag).toBe(gtag);
    expect(gtag).toHaveBeenCalledOnceWith('event', 'generate_lead', jasmine.objectContaining({ lead_type: 'contact' }));
  });

  it('does not break the customer flow if a blocked or broken analytics script throws', () => {
    browser.dataLayer = [];
    spyOn(browser.dataLayer, 'push').and.throwError('Analytics blocked');
    expect(() => service.trackLead('contact')).not.toThrow();
  });

  it('removes its listener when destroyed', () => {
    fixture.innerHTML = '<a href="tel:+381659775995">Pozovi</a>';
    service.startPhoneTracking();
    service.ngOnDestroy();
    fixture.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(browser.dataLayer).toEqual([]);
  });
});

describe('AnalyticsService on the server', () => {
  it('never queues client events during SSR or prerendering', () => {
    const layer: unknown[] = [];
    const service = new AnalyticsService(
      { defaultView: { dataLayer: layer } } as unknown as Document,
      'server',
      new NgZone({ enableLongStackTrace: false })
    );
    expect(() => service.startPhoneTracking()).not.toThrow();
    service.trackLead('contact');
    expect(layer).toEqual([]);
  });
});
