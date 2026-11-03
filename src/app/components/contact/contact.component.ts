import { Component, OnInit } from '@angular/core';
import emailjs from '@emailjs/browser';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SeoService } from '../../services/seo.service';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './contact.component.html',
})
export class ContactComponent implements OnInit {
  constructor(private seo: SeoService, private route: ActivatedRoute, private analytics: AnalyticsService) {}

  isCustomQuote = false;
  isSending = false;
  successMessage = '';
  errorMessage = '';

  contact: any = {
    name: '',
    email: '',
    phone: '',
    message: ''
  };

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const sirina = params.get('sirina');
      const visina = params.get('visina');
      const dubina = params.get('dubina');

      if (sirina && visina && dubina) {
        this.isCustomQuote = true;
        this.contact.message = `Upit za masku po meri\nModel: ${params.get('model') || 'Maska za klimu'}\nDimenzije maske: ${sirina} × ${visina} × ${dubina} mm\nBoja: ${params.get('boja') || 'po dogovoru'}\nKoličina: ${params.get('kolicina') || '1'}\n\nMolim vas da mi javite cenu i rok izrade.`;
      }
    });

    this.seo.updateSeo({
      title: 'Kontakt – Maske za klimu po meri | maskezaklimu.rs',
      description: 'Kontaktirajte nas za ponudu maske za klimu po meri. Pošaljite dimenzije spoljne jedinice, izaberite šaru i boju – odgovaramo brzo telefonom ili putem forme.',
      url: 'https://maskezaklimu.rs/kontakt',
      image: 'https://maskezaklimu.rs/assets/maska-za-klimu-sitni-listovi.webp'
    });

    this.seo.setJsonLd('kontakt-webpage-schema', {
      '@context': 'https://schema.org',
      '@type': 'ContactPage',
      name: 'Kontakt – Maske za klimu',
      url: 'https://maskezaklimu.rs/kontakt',
      description: 'Kontakt stranica za upite o maskama za klimu, cenama i izradi po meri.',
      inLanguage: 'sr-RS',
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Maske za klimu', item: 'https://maskezaklimu.rs/' },
          { '@type': 'ListItem', position: 2, name: 'Kontakt', item: 'https://maskezaklimu.rs/kontakt' }
        ]
      }
    });
  }

  async sendMessage(form: NgForm): Promise<void> {
    if (this.isSending) {
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';
    if (form.invalid || !this.isContactFormComplete()) {
      form.form.markAllAsTouched();
      this.errorMessage = 'Popunite ime, ispravnu email adresu, telefon i poruku pre slanja.';
      return;
    }

    const templateParams = {
      name: this.contact.name.trim(),
      email: this.contact.email.trim(),
      phone: this.contact.phone.trim(),
      message: this.contact.message.trim()
    };

    this.isSending = true;
    try {
      await emailjs.send('service_gmail', 'template_8j5m935', templateParams, '_lXhY7X4MAMwrA-lj');
      this.analytics.trackLead(this.isCustomQuote ? 'custom_quote' : 'contact');
      this.successMessage = 'Vaš upit je poslat. Javićemo vam se na navedeni telefon ili email.';
      this.contact = { name: '', email: '', phone: '', message: '' };
      form.resetForm(this.contact);
    } catch {
      this.errorMessage = 'Upit nije poslat. Vaši podaci su sačuvani u formi. Pokušajte ponovo ili nas pozovite na 065 977 5995.';
    } finally {
      this.isSending = false;
    }
  }

  isContactFormComplete(): boolean {
    return Boolean(
      this.contact.name?.trim() &&
      this.contact.email?.trim() &&
      this.contact.phone?.trim() &&
      this.contact.message?.trim()
    );
  }
}
