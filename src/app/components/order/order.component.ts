import { Component, OnInit } from '@angular/core';
import { MaskaService, opisVelicine } from '../../services/maska.service';
import emailjs from '@emailjs/browser';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-order',
  standalone:true,
  imports: [CommonModule, FormsModule],
  templateUrl: './order.component.html',
  styleUrls: ['./order.component.css']
})
export class OrderComponent implements OnInit {
  cartProducts: any[] = [];
  isSending = false;
  orderSent = false;
  errorMessage = '';

  order: any = {
    firstName: '',
    lastName: '',
    phone: '',
    address: ''
  };

  baseUrl: string = 'https://maskezaklimu.rs/';
  opisVelicine = opisVelicine;

  constructor(private maskaService: MaskaService, private meta: Meta, private title: Title, private analytics: AnalyticsService) {}

  ngOnInit(): void {
    this.cartProducts = this.maskaService.getCartProducts();
    this.title.setTitle('Narudžbina | Maske za klimu');
    this.meta.updateTag({ name: 'robots', content: 'noindex, follow' });
}

  getTotalPrice() {
    return this.maskaService.getTotalPrice();
  }

  getDiscountPrice(product: any): number {
    return Math.round(product.cena - (product.cena * product.popust) / 100);
  }

  getImageUrl(slika: string): string {
    return slika.startsWith('assets') ? `${this.baseUrl}${slika}` : slika;
  }

  async submitOrder(form: NgForm): Promise<void> {
    if (this.isSending || this.orderSent) return;
    this.errorMessage = '';
    if (form.invalid || this.cartProducts.length === 0 ||
        ![this.order.firstName, this.order.lastName, this.order.phone, this.order.address].every(value => value.trim())) {
      form.form.markAllAsTouched();
      this.errorMessage = 'Popunite ime, prezime, telefon i adresu i proverite da li je proizvod u korpi.';
      return;
    }

    const templateParams = {
      firstName: this.order.firstName,
      lastName: this.order.lastName,
      phone: this.order.phone,
      address: this.order.address,
      cartProducts: this.cartProducts.map(product => ({
        // Veličina je u nazivu da bi se videla u postojećem EmailJS šablonu.
        naziv: `${product.naziv} – veličina ${opisVelicine(product.velicina)}`,
        velicina: opisVelicine(product.velicina),
        kolicina: product.kolicina,
        boja: product.boja,
        cena: this.getDiscountPrice(product) * product.kolicina,
        slika: this.getImageUrl(product.slika[0].url)
      })),
      totalPrice: this.getTotalPrice()
    };

    this.isSending = true;
    try {
      await emailjs.send('service_gmail', 'template_n00s0ad', templateParams, '_lXhY7X4MAMwrA-lj');
      this.orderSent = true;
      this.analytics.trackLead('order_request', this.cartProducts.reduce((count, product) => count + product.kolicina, 0));
    } catch {
      this.errorMessage = 'Zahtev za porudžbinu nije poslat. Podaci i korpa su sačuvani. Pokušajte ponovo ili nas pozovite na 065 977 5995.';
    } finally {
      this.isSending = false;
    }
  }
}
