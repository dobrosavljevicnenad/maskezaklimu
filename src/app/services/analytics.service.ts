import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, NgZone, OnDestroy, PLATFORM_ID } from '@angular/core';

export type LeadType = 'contact' | 'custom_quote' | 'order_request';
type PhoneLocation = 'floating_call' | 'header' | 'footer' | 'product' | 'contact' | 'home' | 'content';

interface AnalyticsEvent {
  event: 'phone_click' | 'generate_lead';
  site_domain: string;
  page_path: string;
  page_location: string;
  phone_location: PhoneLocation | 'none';
  form_id: 'contact' | 'order' | 'none';
  lead_type: LeadType | 'none';
  item_count: number;
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService implements OnDestroy {
  private removeClickListener?: () => void;

  constructor(
    @Inject(DOCUMENT) private document: Document,
    @Inject(PLATFORM_ID) private platformId: Object,
    private zone: NgZone
  ) {}

  startPhoneTracking(): void {
    if (!isPlatformBrowser(this.platformId) || this.removeClickListener) return;

    this.zone.runOutsideAngular(() => {
      const onClick = (event: MouseEvent) => {
        if (event.button !== 0 || !(event.target instanceof Element)) return;
        const link = event.target.closest<HTMLAnchorElement>('a[href]');
        if (!link || !/^tel:/i.test(link.getAttribute('href')?.trim() || '')) return;
        this.push('phone_click', { phone_location: this.phoneLocation(link) });
      };
      // Capture also covers links whose parent stops event bubbling. Never block dialing.
      this.document.addEventListener('click', onClick, true);
      this.removeClickListener = () => this.document.removeEventListener('click', onClick, true);
    });
  }

  trackLead(leadType: LeadType, itemCount = 0): void {
    this.push('generate_lead', {
      form_id: leadType === 'order_request' ? 'order' : 'contact',
      lead_type: leadType,
      item_count: Number.isFinite(itemCount) ? Math.max(0, Math.floor(itemCount)) : 0
    });
  }

  ngOnDestroy(): void {
    this.removeClickListener?.();
    this.removeClickListener = undefined;
  }

  private phoneLocation(link: HTMLAnchorElement): PhoneLocation {
    if (link.closest('.call-dock')) return 'floating_call';
    if (link.closest('app-header')) return 'header';
    if (link.closest('app-footer')) return 'footer';
    if (link.closest('app-maska-detail')) return 'product';
    if (link.closest('app-contact')) return 'contact';
    if (link.closest('app-home')) return 'home';
    return 'content';
  }

  private push(event: AnalyticsEvent['event'], details: Partial<Pick<AnalyticsEvent, 'phone_location' | 'form_id' | 'lead_type' | 'item_count'>>): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      const browser = this.document.defaultView as (Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }) | null;
      if (!browser) return;
      const { origin, hostname, pathname } = browser.location;
      // Explicit fields only: no customer data, form text, URL query or fragment.
      // Reset event-specific fields so a previous lead cannot be attached to a phone click.
      const payload: AnalyticsEvent = {
        event,
        site_domain: hostname,
        page_path: pathname,
        page_location: origin + pathname,
        phone_location: 'none',
        form_id: 'none',
        lead_type: 'none',
        item_count: 0,
        ...details
      };
      browser.dataLayer = browser.dataLayer || [];
      browser.gtag = browser.gtag || function (..._args: unknown[]) {
        browser.dataLayer!.push(arguments);
      };
      const { event: eventName, ...parameters } = payload;
      browser.gtag('event', eventName, parameters);
    } catch {
      // Analytics must never turn a delivered inquiry into a customer-facing failure.
    }
  }
}
