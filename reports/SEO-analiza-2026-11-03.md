# SEO i prodajna analiza: maskezaklimu.rs i maskezaradijatore.rs

Datum: 3. novembar 2026. Analiza javnih sajtova, oba lokalna projekta i dostavljenih Search Console podataka. Korisnik navodi slabije pozive približno poslednje dve nedelje.

## Zaključak

Postoje konkretne popravke koje imaju smisla odmah, ali dostavljeni tromesečni zbir ne dokazuje pad pozicija u poslednje dve nedelje. Potrebno je odvojiti pad tražnje, pad vidljivosti i pad pretvaranja poseta u upite. Najdirektniji problem za pozive pronađen je na mobilnim stranicama proizvoda za klime: jedini telefonski link je skriven na malom ekranu. Redizajn proizvoda od 26. oktobra uklonio je raniji poziv iz sadržaja proizvoda.

Na radijatorima su najveći jasno izmereni tehnički propusti neusklađene canonical adrese na 17 unutrašnjih stranica i tri slike ukupne veličine 7,37 MB. Sadržaj već pokriva skoro sve dostavljene grupe upita; prioritet su prodajni dokaz, jasna ponuda, pristup kontaktu i uklanjanje tehničkih nedoslednosti.

## Obim i granice provere

- Provereno 39 URL-ova iz javnog sitemap-a za klime i 18 za radijatore. Svih 57 nakon eventualnih preusmeravanja vraćaju 200, imaju jedan H1 i nemaju noindex u preuzetom HTML-u.
- Oba sajta vraćaju sadržaj, modele i metapodatke već u početnom HTML-u. Nije pronađen problem prazne Angular aplikacije na ovim stranicama.
- robots.txt i sitemap.xml su dostupni. HTTP i www početne adrese preusmeravaju 301 na HTTPS bez www.
- Provereno 19 različitih slika iz img elemenata tih stranica: sve su dostupne i vraćaju sliku. Pri razrešavanju putanja uvažen je base href="/".
- Provereni primeri nepostojećih putanja, alternativnih URL-ova i korpe/naručivanja. Korpa i order na klimama imaju noindex.
- Nije ostvaren pristup privatnom Search Console-u, Analytics-u, Tag Manager-u, EmailJS nalogu ni Google Business Profile-u. Dostava upita mejlom i stvarni telefonski pozivi nisu provereni slanjem poruka.
- Nije izvršeno interaktivno testiranje pregledača niti Lighthouse/CrUX merenje. Veličine datoteka jesu izmerene; Core Web Vitals i realna brzina korisnika nisu.
- Pretraga i konkurentske stranice služe za poređenje ponude i sadržaja. Ovo nije pouzdano merenje Google pozicija iz Srbije, po gradu i uređaju. Nije potvrđena kazna, algoritamski uzrok ni konkretan konkurent koji je preuzeo poziciju.
- Postoje ranije lokalne izmene korisnika u oba projekta. Sačuvane su. Neke ispravke već postoje lokalno, ali još nisu u javnom HTML-u; to je posebno označeno dalje.

Detaljna tehnička evidencija: `seo-evidence-2026-11-03.json`, `seo-extra-evidence-2026-11-03.json`, `seo-competitor-evidence-2026-11-03.json`. Ponovljiva provera: `node reports/seo-audit.mjs` iz foldera za klime. Skripta šalje samo javne GET/HEAD zahteve.

## Šta pokazuju dostavljeni podaci

CTR je broj klikova podeljen brojem prikaza. Nema dostavljenih prosečnih pozicija ni prethodnog perioda.

| Sajt / upit | Klikovi | Prikazi | CTR |
|---|---:|---:|---:|
| Klime: maska za klimu | 103 | 1.007 | 10,2% |
| Klime: maske za klimu | 151 | 719 | 21,0% |
| Klime: maske za klime | 81 | 492 | 16,5% |
| Klime: maska za klimu spolja | 36 | 338 | 10,7% |
| Klime: maska za klimu unutra | 18 | 288 | 6,3% |
| Klime: maska za spoljnu jedinicu klime | 28 | 183 | 15,3% |
| Klime: maske za klime cena | 18 | 174 | 10,3% |
| Klime: zakon o klimama na fasadi | 3 | 160 | 1,9% |
| Klime: ukrasna kutija za klimu | 9 | 130 | 6,9% |
| Klime: zastita za spoljnu jedinicu klime | 12 | 118 | 10,2% |
| Radijatori: maske za radijatore | 285 | 1.928 | 14,8% |
| Radijatori: maska za radijator | 276 | 2.348 | 11,8% |
| Radijatori: jysk maske za radijatore | 92 | 777 | 11,8% |
| Radijatori: maske za radijator | 55 | 340 | 16,2% |
| Radijatori: gdje kupiti maske za radijatore | 25 | 210 | 11,9% |
| Radijatori: maska za radijator cena | 25 | 137 | 18,2% |
| Radijatori: maske za radijatore cena | 23 | 205 | 11,2% |
| Radijatori: maske za cevi od grejanja | 19 | 224 | 8,5% |
| Radijatori: gotove maske za radijatore | 19 | 217 | 8,8% |
| Radijatori: maska za radijatore | 18 | 142 | 12,7% |

Samo ovih deset upita donelo je 559 klikova klimama i 837 radijatorima. To nisu ukupne posete sajtovima niti broj različitih ljudi. Tri glavna upita za klime imaju zajedno 335 klikova; dva glavna za radijatore 561. Ove vrednosti potvrđuju da je u posmatrana tri meseca postojala relevantna posećenost. Ne otkrivaju šta se dogodilo u poslednjih 14 dana i ne dokazuju ni prvo mesto ni odsustvo pada.

Upiti sa „JYSK”, „gdje”, „unutra” i „cevi” mogu dovesti ljude sa drugačijim budžetom, lokacijom ili potrebnim proizvodom. Njihov klik nema nužno istu verovatnoću kupovine kao precizan upit za metalnu masku po meri. To treba proveriti po zemlji i ulaznoj stranici.

## Prioritet 1: vratiti jednostavan put do poziva i izmeriti upite

### Klime: telefonski link je skriven na mobilnim stranicama proizvoda

Na svih šest javnih proizvoda evidentiran je samo jedan tel link: zajedničko dugme zaglavlja sa klasom `hidden sm:inline-flex`. Isti problem postoji na kontakt strani. Na malim ekranima taj link nije prikazan po pravilima responsive klasa. Broj u footer-u je običan tekst. Plutajući poziv je deo HomeComponent-a, pa se prikazuje samo na početnoj.

U git istoriji commit `3415102`, 26.10.2026, menja prikaz proizvoda i kontakt formu. U prethodnoj verziji proizvoda postojao je poseban `tel:` poziv u sadržaju. U sadašnjem proizvodu njega nema. Datum je unutar prijavljenog perioda, ali nije dokaz da je ova izmena uzrok celog pada, naročito za drugi sajt.

Preporuka: zajedničko, stalno vidljivo mobilno dugme „Pozovi” na svim stranicama, plus jasno dugme uz cenu na proizvodu. Ponuditi slanje fotografije i mera preko stvarno korišćenog Viber-a ili WhatsApp-a. Na kontakt strani i footer-u broj treba da bude klikabilan. Zadržati izbor kupovine kroz korpu za ljude kojima to odgovara.

Lokacije: `src/app/components/header/header.component.html`, `src/app/components/home/home.component.html`, `src/app/components/maska-detail/maska-detail.component.html`, footer i app layout.

### Kontakt forma za klime i EmailJS

Od 26.10. su ime, mejl, telefon i poruka obavezni, a slanje je onemogućeno dok sva četiri nisu popunjena. To nije potvrđena programska greška, ali povećava napor za kupca koji želi samo povratni poziv. Sadašnji javni HTML to potvrđuje; raniji indeksirani tekst pretrage još prikazuje stariju formu, pa se za ovaj nalaz koristi direktno preuzeta stranica.

Preporuka: kratak upit sa telefonom i porukom; mejl opcion ako proces dozvoljava. Prikazati razumljivu validaciju i status slanja. Kontakt i narudžbine šalju se preko EmailJS-a. Vlasnik treba da proveri stvaran prijem jednog upita i jedne test porudžbine, kvotu, povezani mejl i spam folder. Nije utvrđeno da slanje trenutno ne radi.

### Radijatori: „pošaljite mere” vodi uglavnom na poziv

Kontakt stranica kaže da se pošalje upit, ali u njenom pregledanom sadržaju nema forme ni direktnog kanala za prilaganje fotografije. Dodati jednostavan upit ili poruke, uz poziv koji već postoji. Kupcu po meri fotografija i skica često olakšavaju početak razgovora.

### Merenje

Na klimama je u javnom HTML-u GTM-5FLR4QT4. Iz toga se ne može zaključiti da li je GA4 pravilno podešen ili meri pozive. Na radijatorima nije pronađen GTM/GA identifikator u pregledanom HTML-u niti u izvornom kodu; to nije dokaz da ne postoji neko serversko merenje.

Postaviti i proveriti događaje za klik na telefon, poruke, uspešno poslat upit i potvrđenu narudžbinu. Uključiti hostname, putanju i proizvod. Klik na telefon je namera pozivanja, ne dokaz uspostavljenog poziva. Pošto je isti broj na oba sajta, treba i jednostavna evidencija stvarnih upita i prodaja po izvoru kada je izvor poznat.

## Prioritet 2: radijatori — slike i canonical

### Slike

Izmerene javne datoteke:

| Slika | Veličina |
|---|---:|
| maska-za-radijator.png | 2.170.532 B |
| maska-za-radijator-linije.png | 2.586.107 B |
| maska-za-radijator-bez-sare.png | 2.609.014 B |
| Ukupno, tri različite slike | 7.365.653 B |

Glavna slika je u početnom prikazu i ima fetchpriority high. Na početnoj se iste datoteke pojavljuju na više mesta; browser kešira isti URL, pa zbir ne treba ponovo množiti brojem img elemenata. Većina nema deklarisane širinu i visinu.

Napraviti WebP/AVIF varijante, više rezolucija kroz srcset/sizes, definisati dimenzije ili aspect-ratio. Samo glavna slika treba prioritet; ostale učitavati po potrebi. Kao praktičan cilj kvaliteta i veličine probati približno 100–250 KB za prikaznu varijantu fotografije, uz vizuelnu proveru; to nije Google pravilo. Proveriti i logo/favikone. Posle izmene izmeriti mobilni PageSpeed i pratiti stvarne Core Web Vitals. Ovde nije izmeren LCP ili potvrđen pad zbog brzine.

Na klimama i crtež dimenzija ima 1.760.261 B; i njega optimizovati. Glavna WebP fotografija klima ima 388.600 B.

### Canonical

Primer sa javnog sajta:

1. `/maske-za-radijatore-cena` vraća 301 na `/maske-za-radijatore-cena/`.
2. Krajnja stranica vraća 200, ali canonical je adresa bez završne kose crte.
3. Sitemap i navigacija takođe uglavnom koriste verziju bez nje.

Isti obrazac je potvrđen na svih 17 unutrašnjih sitemap stranica. To šalje neusaglašene signale; Google može sam izabrati verziju, pa ovo ne znači automatski gubitak svih rangiranja.

Odabrati jednu konvenciju i uskladiti hosting, canonical, sitemap i interne linkove. Prvo pogledati Google-selected canonical u GSC za važne stranice. Praktične opcije su zadržati završnu crtu i svuda je koristiti ili prilagoditi statički izlaz/hosting za adrese bez nje. Projektu za klime već postoji `scripts/flatten-prerender.js`, ali njegovo kopiranje samo po sebi nije dokaz da je hosting za radijatore identično podešen. Ne raditi nepotrebno preimenovanje svih slugova.

[Google: canonical, preusmeravanja i sitemap](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## Prioritet 3: dokaz proizvoda i jasna ponuda

### Stvarni radovi

Radijatorska galerija koristi iste tri slike kao katalog i početna. Nema zasebne kolekcije izvedenih radova u podacima koje galerija koristi, iako tekst obećava primere u stvarnim prostorima. To smanjuje količinu novih informacija koju galerija daje kupcu. Ne može se samo iz izgleda slike pouzdano utvrditi kako je napravljena.

Dodati stvarne fotografije konkretnih isporuka i montaža: pre/posle, čelo, bok, otvor za termostat, gornja rešetka, nosači i skidanje radi čišćenja. Uz rad napisati stvarne dimenzije, materijal, boju, rok, grad uz dozvolu i okvirnu/tačnu cenu tog primera. Na klimama već postoje fotografije instalacija iz Smedereva, Leštana, Zemuna i drugih lokacija; njih više uključiti u prodajne stranice, umesto da dokaz ostane samo u galeriji.

Za početak je korisnije napraviti nekoliko dobro dokumentovanih radova nego još deset opštih članaka. Kratak autentičan video sklapanja i montaže može odgovoriti na pitanja koja tekst stalno ponavlja.

### Cena i uslovi

Na radijatorima se obećava 13.480 RSD za sve dimenzije, uzorke i boje. Ako je to stvarna ponuda bez ograničenja, objasniti je primerima. Ako postoji maksimalna dimenzija, doplata ili druga granica, jasno je navesti uz cenu i uskladiti schema podatke. Razdvojiti cenu proizvoda, dostavu, montažu i ukupan rok. Ne menjati cenu na „od” ako sadašnja fiksna cena zaista važi.

Na klimama je javna stranica povraćaja tokom provere govorila o 24 sata, dok zajednički Product JSON-LD kaže 14 dana i besplatan povraćaj. JSON-LD navodi i dostavu 0 RSD. To treba uskladiti sa stvarnim uslovima. Ovo je nalaz nedoslednosti sadržaja, a ne pravni zaključak o pravilnoj politici. Lokalna neobjavljena verzija već menja politiku i uklanja zajednički Product blok; proveriti završni javni rezultat posle objave tih postojećih izmena.

### Recenzije

Na javnim radijatorima postoje ocena 4,9 i 53 recenzije; u kodu je zbir upisan fiksno, uz tri prikazana komentara. Nije pronađen izvor preostalih ocena, ali to ne dokazuje da ne postoje. Proveriti da zbir i komentari potiču od stvarnih kupaca. Ako nisu zasnovani na stvarnim iskustvima, ukloniti ih iz prikaza i structured data; ako jesu, omogućiti jasnu proveru i čitanje recenzija.

[Google pravila o recenzijama](https://developers.google.com/search/docs/appearance/structured-data/review-snippet) i [relevantnosti structured data](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

## Poređenje konkurencije

Cene su javno oglašene tokom pregleda. Proizvodi se razlikuju po materijalu, dimenzijama, završnoj obradi i montaži, pa ovo nije poređenje identičnih artikala. Navedeni sajtovi nisu potvrđeni kao tačno određene pozicije Google Srbija.

| Konkurent | Zapažena ponuda / prezentacija | Pouka za tvoje sajtove |
|---|---|---|
| [maskazaklimu.rs](https://maskazaklimu.rs/) | Modeli 12.000–18.000 RSD, standardne mere i tvrdnja o izradi po meri za tri radna dana; odvojena ponuda unutrašnje i spoljne jedinice | Jasno objasni šta kupac dobija za 13.480 RSD, koje mere pokriva i kada dobija proizvod. Pokrij unutrašnju masku samo stvarnom ponudom i primerima. |
| [Premium Metal Art](https://www.premiummetalart.rs/maske-za-klime-16) | Na javnoj stranici 12 modela po 18.760 RSD, paleta šara i sekcija izvedenih radova; naveden rok 10–15 dana | Tvoja cena može biti konkurentna. Važnije je pokazati izbor i dokaz izrade nego odmah nuditi popust. |
| [Elbraco](https://www.elbraco.rs/catalog/maske-za-klime-365) | Dva BM01 modela od Alubond-a, dimenzija 90 × 65 × 45 cm, po 17.951 RSD, direktna kupovina | Konkretne mere, materijal i način naručivanja pomažu kupcu da odluči. |
| [maskazaradijator.rs](https://maskazaradijator.rs/) | Galerija modela/radova, iverica 50–100 €/dužni metar, MDF 150–300 €/dužni metar, navedena ugradnja u ceni | Metalnu ponudu treba uporediti sa celim rešenjem: materijal, mere, montaža, cena. Galerija treba da donese dodatne dokaze. |
| [MLC Solutions](https://www.mlcsolutions.rs/maske-za-radijatore.html) | Metal po meri, izbor perforacija i RAL boja, opis skidanja radi čišćenja | „Metal, CNC, po meri” nude i drugi. Razliku pokaži detaljima konstrukcije, postupkom i izvedenim primerima. |
| [ThermoFrigo](https://thermofrigo.rs/maska-za-klimu/) | Tehnička tabela za veličine 12 i 18, opis ventilacije i servisnog pristupa | Dodati proverljive tehničke podatke i pristup servisu, uz proveru kompatibilnosti prema konkretnom uređaju. |

## Sadržaj i struktura pretrage

Glavne varijante „maska/maske za klimu/klime” ne zahtevaju svaka svoju stranicu. Isto važi za jedninu i množinu kod radijatora. Postojeće početne već sadrže te varijante.

| Grupa upita | Predloženi glavni cilj | Šta poboljšati |
|---|---|---|
| maska za klimu / maske za klimu / maske za klime | Početna za klime | Jasna ponuda, modeli, dokazi rada i direktan kontakt |
| cena maski za klimu | Postojeća /maske-za-klime-cena | Cenovnik po veličini/modelu, dostava, sadržaj paketa, primer konačne cene |
| maska spolja / spoljna jedinica / zaštita | Postojeća /maska-za-klimu-spolja | Stvarna montaža, protok vazduha i servisni pristup |
| maska za klimu unutra | Postojeća /maska-za-klimu-unutra | Fotografije i specifikacije stvarnog proizvoda, kompatibilnost; upit može značiti i rezervni plastični deo |
| maske za radijatore / maska za radijator | Početna i smisleno diferenciran katalog | Odrediti uloge na osnovu GSC: početna ponuda, katalog konkretan izbor |
| cena radijatorske maske | Postojeća /maske-za-radijatore-cena | Precizan opseg fiksne cene, dostava, montaža |
| gotove maske / JYSK | Katalog i pošteno poređenje u postojećem sadržaju | Objasniti standardne dimenzije i izradu nakon narudžbine; ne predstavljati ponudu kao JYSK |
| maske za cevi | Postojeća /maska-za-cevi-radijatora | Fotografija obloge cevi, skica, mere i cena ako se stvarno proizvodi |

Na radijatorima početna i /maske-za-radijatore ciljaju sličnu nameru. To je kandidat za proveru, ne potvrđena kanibalizacija. U GSC filtrirati jedan upit pa otvoriti Pages. Ako se URL-ovi smenjuju uz pad i nemaju različitu vrednost, razdvojiti sadržaj ili planski spojiti uz 301. Ne brisati postojeću stranicu samo zato što se ključna reč ponavlja.

Na klimama postoji 15 gradskih stranica sa sličnim obrascem ponude, dostave, cene i FAQ-a. Prioritet dati lokacijama sa stvarnim projektima i posebnom korisnom informacijom. Generičkim stranicama dodati stvarne radove, uslove preuzimanja/dostave ili ih konsolidovati nakon provere učinka. Grad nije fizička poslovnica samo zato što se tamo dostavlja. Zadržati stvarnu adresu radionice. [Google doorway smernice](https://developers.google.com/search/docs/essentials/spam-policies#doorway-abuse) objašnjavaju rizik serije sličnih odredišnih stranica; ovim pregledom nije potvrđena sankcija.

Na oba sajta izbegavati nedokumentovane apsolutne tvrdnje o uticaju na rad klime ili grejanje i paušalno omalovažavanje svih MDF/drvenih rešenja. Bolje objasniti konstrukciju, otvore, pristup ventilima, pravilnu montažu i granice onoga što je stvarno provereno. Za kupca je korisniji konkretan tehnički crtež od još jednog pasusa sa istim ključnim rečima.

## Ostale tehničke preporuke

- Nepostojeća probna putanja na oba domena vraća 200 i početni/sličan HTML. Za nepostojeće stranice vratiti pravu 404 stranicu i HTTP 404; ne preusmeravati sve na početnu. Za trajno uklonjene proizvode razlikovati stvarnu zamenu od nepostojećeg sadržaja. To je higijena indeksiranja na ovom malom obimu, ne potvrđen glavni razlog pada. [Google o HTTP statusima](https://developers.google.com/crawling/docs/troubleshooting/http-status-codes).
- Javni sajt za klime ima generički Product JSON-LD na svih 39 sitemap stranica, uključujući Kontakt, O nama i članke. Proizvodi imaju i drugi specifičan Product blok. Zajednički graf takođe sadrži početni WebPage na unutrašnjim stranicama. Ukloniti nepotrebno ponavljanje i ostaviti podatke koji opisuju konkretnu stranicu. U lokalnoj već postojećoj izmeni src/index.html generički Product je uklonjen; završiti proveru nakon objave. [Google Product smernice](https://developers.google.com/search/docs/appearance/structured-data/product-snippet).
- Za radijatore razmotriti posebne stranice modela tek kada mogu da sadrže različite fotografije, tehničke podatke i ponudu. Sada sva tri modela vode na isti katalog, a slugovi modela iz servisa nemaju posebne rute.
- Klime imaju veoma duge naslove pojedinačnih proizvoda. Mogu se skratiti u jasan naziv modela, stvarnu cenu i brend; nije potrebno menjati već indeksirane URL-ove zbog njihove dužine. Naslovi početnih „Najpovoljnije cene” ne objašnjavaju proizvod toliko dobro kao tačna cena i materijal, ali CTR već postoji i promenu treba pratiti.
- FAQ odgovore zadržati za kupce. Ne ulagati vreme u dodatne FAQPage blokove radi bogatijih rezultata: Google navodi da FAQ rich results više nisu prikazani od 7. maja 2026. To ne objašnjava nov pad u oktobru. [Zvanična evidencija](https://developers.google.com/search/updates#may-2026).
- Nema razloga dodavati još meta keywords, nabrajanja sinonima u alt opise ili menjati sitemap priority radi očekivanog skoka. Korisnije su tačne slike, razumljivi nazivi i korisni interni linkovi.

## Google Business Profile i spoljne preporuke

Proveriti postojeći profil stvarne radionice: telefon, radno vreme, adresu/oblast usluge, oba proizvoda i stvarne fotografije. Ako profil ne postoji, razmotriti njegovo otvaranje uz stvarne poslovne podatke. Ista radionica ne zahteva zaseban profil za svaki domen ili svaki grad dostave.

Od zadovoljnih kupaca tražiti iskrenu recenziju bez uslovljavanja pozitivnom ocenom. Povezati konkretne radove i sajt kroz stvarna partnerstva sa monterima klima, instalaterima grejanja, arhitektama i upravnicima objekata. Cilj su stvarne preporuke i relevantni linkovi sa prikazom rada. Uskladiti naziv SZMR Đorđević i kontakt podatke sa oba sajta i profilom. [Google o lokalnoj relevantnosti, udaljenosti i poznatosti](https://support.google.com/business/answer/7091).

## Kako utvrditi šta se desilo poslednje dve nedelje

Za svaki domen u GSC Performance > Search results uključiti klikove, prikaze, CTR i prosečnu poziciju. Koristiti poslednjih 14 kompletnih dostupnih dana i prethodnih 14, istu zemlju i isti tip pretrage. Primer: ako je poslednji kompletan dan 1. novembar, porediti 19.10–1.11 sa 5.10–18.10. Naknadno pogledati i isti period prethodne godine, ako postoji istorija. Ne koristiti delimičan tekući dan.

1. Sačuvati pregled bez filtera, pa izdvojiti Srbiju i mobilni uređaj. Odvojeno proveriti druge zemlje; „gdje” samo po sebi ne dokazuje lokaciju.
2. Posmatrati iste glavne upite u oba perioda; prosek celog sajta može da se promeni zbog novih upita sa lošijim pozicijama.
3. Za svaki važan upit pogledati Pages, a za svaku glavnu ulaznu stranicu Queries. Proveriti da li je pad na početnoj, proizvodima ili samo člancima.
4. Za radijatorske početnu, katalog i cenovnik proveriti URL Inspection i Google-selected canonical. Pogledati Page indexing, Manual actions i Security issues.
5. Uporediti sa brojem upita/poziva i izmenama 23, 26. i 27. oktobra. Beležiti datume sledećih objava da bi se ishod mogao tumačiti.

| Rezultat poređenja | Šta prvo proveriti |
|---|---|
| Manje prikaza, slične pozicije istih upita | Tražnju, sezonalnost i zemlje; prikazi su samo posredan pokazatelj tražnje |
| Lošije pozicije i manje klikova za iste upite | Tehničke nalaze, promenu odredišne stranice i konkurenciju |
| Slične pozicije/prikazi, slabiji CTR | Promenu izgleda rezultata, konkurentsku ponudu i naslov/opis |
| Sličan broj relevantnih klikova, manje stvarnih upita | Mobilni kontakt, prijem forme, ponudu i telefonsku dostupnost |
| Pad jednog URL-a uz rast drugog | Promenu URL-a koji Google prikazuje, preusmeravanja i ukupan rezultat grupe |

Ove dijagnostičke grane su smernice, ne automatski dokaz uzroka. [Google vodič za istraživanje pada pretrage](https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops).

## Redosled rada

| Kada | Posao | Provera uspeha |
|---|---|---|
| Danas / naredna 2 dana | Poređenje GSC 14/14; globalni mobilni poziv za klime; proveriti prijem upita i stvarnu telefonsku dostupnost; podesiti merenje | Poziv je vidljiv na proizvodu i kontaktu; upit stvarno stiže; događaji se vide u merenju |
| Prva nedelja | Slike radijatora, canonical usklađivanje, prava 404, proveriti i dovršiti već pripremljene lokalne ispravke | Manji prenosi slika; konačni 200 URL jednak canonical-u; nepostojeće putanje 404; uslovi i schema saglasni |
| Druga nedelja | Nekoliko dokumentovanih stvarnih radova, kratki video montaže, jasna ukupna ponuda i kanal za fotografije/merenja | Kupac može da vidi stvaran proizvod, izabere i pošalje podatke bez dodatnog traženja kontakta |
| Treća i četvrta nedelja | Diferencirati katalog/početnu po GSC nalazima; unaprediti gradske stranice sa dokazima; profil radionice i partnerstva | Relevantni organski upiti, kvalifikovani upiti i prodaje po sajtu; zatim pozicije i CTR istih glavnih upita |

Ne postoji osnova za obećanje povratka na prvo mesto u određenom roku. Promene kontakta mogu odmah pomoći posetiocima; SEO ishod zavisi od ponovnog obilaska, indeksiranja, konkurencije i stvarne tražnje. Najvažniji poslovni pokazatelj je broj relevantnih upita i realizovanih porudžbina, uz pozicije i organsku posećenost kao pomoćne pokazatelje.
