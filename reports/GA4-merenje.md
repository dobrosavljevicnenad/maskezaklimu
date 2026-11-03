# GA4 merenje za maskezaklimu.rs

GA4 Measurement ID: `G-SR3444GFCN` — ID koji je vlasnik dostavio 3. novembra 2026.

## Šta je povezano

| Događaj | Kada se beleži | Kako se razlikuje |
|---|---|---|
| `phone_click` | Klik na bilo koji `tel:` link na sajtu, uključujući klik na ikonu unutar linka | `phone_location`: floating_call, header, footer, product, contact, home ili content |
| `generate_lead` | Servis za mejl prihvati kontakt upit | `lead_type=contact`, `form_id=contact` |
| `generate_lead` | Servis prihvati upit za nestandardne dimenzije iz toka „Po meri” | `lead_type=custom_quote`, `form_id=contact` |
| `generate_lead` | Servis prihvati zahtev za porudžbinu | `lead_type=order_request`, `form_id=order`, `item_count` sadrži zbir količina |

Svaki događaj ima i `site_domain`, `page_path` i `page_location`. Za ove prilagođene događaje URL nema query parametre ni fragment. Imena, email adrese, telefoni kupaca, njihove adrese, poruke i sadržaj korpe ne prosleđuju se Analytics servisu. Telefonski broj odredišta takođe se ne šalje kroz ove prilagođene događaje.

Klik na telefon označava nameru da se pozove. Ne potvrđuje uspostavljen razgovor. Uspešno slanje označava prihvaćen zahtev kod servisa za mejl, a ne potvrđenu kupovinu ili prijem poruke u inbox. Zato se ne šalje `purchase` i ne prijavljuje prihod od ovih zahteva. Google definiše [`generate_lead` kao događaj za pribavljanje upita](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#generate_lead).

Brojanje se ne pokreće na sam klik dugmeta za slanje. Prazna/neispravna forma, odbijeno slanje i ponovljeni klik tokom slanja ne proizvode uspešan lead. Greška ili blokiranje Analytics-a ne prekida poziv i ne pretvara već poslat upit u grešku za kupca.

## Google tag i postojeći GTM

Javna konfiguracija kontejnera `GTM-5FLR4QT4` proverena je 3. novembra 2026: `tags=[]`, `rules=[]`, bez GA4 ID-a. Prazan GTM i njegov noscript iframe zamenjeni su jednim standardnim Google tagom za dostavljeni GA4 ID. Ne dodavati drugi primerak istog taga kroz GTM ili ponovo lepiti instalacioni snippet.

Tag se automatski učitava samo na `maskezaklimu.rs` i `www.maskezaklimu.rs`. Na localhost-u, 127.0.0.1 i drugim preglednim domenima događaji ostaju u lokalnom dataLayer redu i ne šalju se u GA4. SSR/prerender uopšte ne proizvodi klijentske događaje.

Stranice prati standardni Google tag. Za Angular navigaciju ostaviti uključeno **Enhanced measurement → Page views → Advanced settings → Page changes based on browser history events**. U kod nije dodato drugo ručno slanje `page_view`, tako da aplikacija nema dva paralelna brojača. [Google uputstvo za SPA i History API](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications).

## Šta uključiti u svom GA4 nalogu

Ove opcije zahtevaju pristup vlasnikovom Google nalogu; nisu menjane ovim kodom.

1. Otvoriti svojstvo za maskezaklimu.rs i proveriti da Web tok prikazuje `G-SR3444GFCN`.
2. U **Admin → Data display → Events** napraviti ili označiti `generate_lead` kao **Key event**. Ako je već označen, ništa dodatno nije potrebno. `phone_click` može ostati običan događaj da se namera pozivanja ne pomeša sa poslatim upitom. [Google uputstvo za ključne događaje](https://support.google.com/analytics/answer/12844695).
3. U **Admin → Data display → Custom definitions → Create custom dimension** dodati sledeće dimenzije sa opsegom **Event**:

| Naziv za prikaz | Event parameter | Namena |
|---|---|---|
| Mesto poziva | `phone_location` | Koje dugme ili deo sajta donosi klikove |
| Vrsta upita | `lead_type` | Kontakt, upit po meri ili zahtev za porudžbinu |
| Forma | `form_id` | Kontakt forma ili forma za porudžbinu |

Nije potrebno ručno kreirati drugi `generate_lead` iz automatskog `form_submit`. Takva kombinacija može dodati drugi brojač ili beležiti pokušaje koji nisu uspešno poslati. Automatski događaji forme i naše potvrde uspešnog slanja imaju različito značenje.

## Kako gledati rezultate

Posle objave koda otvoriti **Reports → Realtime**, pa sa sajta kliknuti na telefon. Treba da se pojavi `phone_click`. Otvoriti njegove parametre i pogledati `phone_location` i stranicu. Kada se pošalje stvaran uspešan upit, pojaviće se `generate_lead`. Nije potrebno praviti dodatne test porudžbine.

Za kasniji pregled u **Explore → Free form** dodati dimenzije Event name, Page path and screen class, Session source / medium, Device category, Country i naše dimenzije Vrsta upita / Mesto poziva. Kao metriku koristiti Event count. Početi od dva odvojena pregleda:

- Filter Event name = `phone_click`; redovi Page path + Mesto poziva; metrika Event count.
- Filter Event name = `generate_lead`; redovi Page path + Vrsta upita; metrika Event count.

Zatim izdvojiti Srbiju i `google / organic`, a mobilne uređaje uporediti sa računarima. Ovo omogućava poređenje relevantnih organskih poseta sa interesovanjem i poslatim upitima. Standardni obrađeni izveštaji nisu trenutni; prvi pregled nakon objave uraditi kroz Realtime. Novi podaci ne mogu rekonstruisati klikove i upite iz prethodnih meseci.

Dok kod nije objavljen na javnom sajtu, novi događaji se neće pojavljivati od posetilaca. Prethodna instrukcija vlasnika da se ne radi push ostaje na snazi.

## Provere implementacije

- Svih 20 ciljanih testova prošlo je u ChromeHeadless-u: prepoznavanje mesta poziva, odsustvo duplih listenera, izostavljanje query/fragment podataka, SSR, blokiran Analytics, razlikovanje vrsta upita, uspeh/neuspeh slanja i zaštita od duplog slanja.
- Produkcijski build prošao; 41 ruta je prerenderovana.
- `node scripts/verify-contact.cjs --analytics` proverava stvarne Angular forme sa simuliranim slanjem. Ne šalje stvarne upite ili porudžbine. U tom režimu dodatno su presretnuti svi API zahtevi EmailJS-a.
- Isti browser test učitava pravu Google biblioteku i proverava GA4 zahteve za `phone_click`, `generate_lead/contact` i `generate_lead/order_request`, sa tačnim Measurement ID-em. Zahtevi kolektoru presreću se i dobijaju lokalni odgovor 204, pa se testovi ne upisuju u GA4. Ovo potvrđuje format slanja, ne potvrđuje prijem u vlasnikovom Realtime izveštaju.
- Bootstrap iz produkcijskog HTML-a proverava se za oba dozvoljena domena i za četiri nedozvoljena lokalna/pregledna domena. Samo dva javna domena učitavaju Google tag i imaju po jednu konfiguraciju.
- Evidencija: `reports/analytics-check/results.json` i `bootstrap.json`.

Kod: `src/app/services/analytics.service.ts`, njegovi testovi, početna App komponenta, uspešne grane kontakt/narudžbina i `src/index.html`.
