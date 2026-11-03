# Dugme za poziv i provera upita — 3. novembar 2026.

Primenjeni skillovi: design-taste-frontend, impeccable i emil-design-eng. Opseg je dorada postojećeg zajedničkog dugmeta, uz očuvanje sajta i ranije urađenih izmena. Kao komponenta sa postojećim vizuelnim okruženjem, ovaj zahvat preskače izvlačenje novog dizajnerskog pravca iz biblioteke.

Pravac: postojeći antracit, bela podloga, nasleđena tipografija i potpuno zaobljeni mali kontrolni elementi. Nisu uvedene nove slike, fontovi, biblioteke ni promotivne tvrdnje. Poziv ostaje običan tel link koji radi bez JavaScript-a.

Ideja: telefonski kontakt radionice ostaje stalno dostupan, a njegov vizuelni značaj prilagođava se prostoru ekrana. Na telefonu je važna kratka jasna akcija; na laptopu se prikazuje i broj.

| Before | After | Why |
|---|---|---|
| Tamnoplavo dugme sa jakom senkom i tankim okvirom | Ravan antracit, bez senke i okvira | Podudara se sa tamnim površinama i glavnim akcijama postojećeg sajta |
| Jednoredni natpis i broj na svakoj širini | Mobilno „Pozovi nas”; od 768 px natpis i broj u dva reda | Mobilno zauzima manje prostora i manje prekriva sadržaj |
| Puna teška ikona | Autorski linijski SVG iste boje kao tekst | Mirniji izgled bez dodatne biblioteke |
| Nema povratne reakcije na pritisak | Kratko smanjenje na 97%, hover pomeraj samo za precizan pokazivač | Potvrda interakcije; nema stalne dekorativne animacije |
| Plavi fokus | Fokus u antracitu; puna pristupačna oznaka sa brojem | Vizuelna usklađenost uz vidljiv fokus tastature |
| Nema posebnog pravila za smanjeno kretanje | Bez pomeranja kada je uključen prefers-reduced-motion | Poštuje izbor korisnika |

## Provere

- Produkcijski Angular build prošao; prerenderovana je 41 ruta.
- Ranije završeno svih 9 testova slanja upita i zahteva za porudžbinu sa simuliranim EmailJS-om.
- Završna provera u Chrome-u: početna, proizvod i kontakt na 360, 390 i 1280 px. Dugme postoji jednom, vidljivo je, vodi na tel:+381659775995 i nema horizontalnog preliva.
- Dodatno na 320 px: dugme široko 136,5 px i visoko 48 px; rubovi unutar ekrana; nema preliva.
- Stvarni Tab/Shift+Tab provereni: fokus dolazi na dugme i ima vidljiv okvir od 2 px.
- Reduced motion: transition-duration 0s, transform none.
- Lokalni lint komponente: 0 FAIL i 0 WARN; git diff --check prošao.
- Skill inspector pokrenut nad produkcijskim prikazom proizvoda na 1440, 768 i 390 px pre izmene, tokom dorade i na finalnoj verziji. Otvoreno svih sedam snimaka svakog kruga. Globalni inspector prijavljuje 14 FAIL / 5 WARN pre i 13 FAIL / 5 WARN posle. To nije potpuno prolazan pregled stranice: postojeće oznake, linije, prelomi naslova i druge stilske karakteristike cele stranice ostaju van opsega ove dorade. Ne tvrdi se da je cela stranica prošla pravila skilla.

## Vizuelna kritika

ROUND 1
Seen in one second: Fotografija proizvoda, a zatim snažno senčeno plutajuće dugme.
Idea (one sentence): Stalni kontakt je vidljiv, ali previše odvojen od izgleda proizvoda.
Live thing: Direktan telefonski poziv.
Layout words by section: postojeća stranica proizvoda=split / poziv=plutajući jednoredni element.
Scores: design 7 · usability 6 · creativity 6 · content 8 → overall 6.6; ograničeno na 6.0 zbog globalnog inspectora.
Caps applied: Postojeći globalni FAIL nalazi; nije ocena samo dugmeta.
Top three problems (most visible first), each with the screenshot it shows in and the fix:
1. mobile-fold.jpg: široko dugme ulazi uz naslov; smanjiti mobilnu širinu.
2. desktop-fold.jpg: senka i plavičasti ton odstupaju od ravnih antracit površina; ukloniti senku i uskladiti boju.
3. desktop-page-01.jpg: broj i akcija su istog reda bez jasne hijerarhije; složiti tekst u dva reda na većem ekranu.

ROUND 2
Seen in one second: Nova donja traka zauzima celu širinu mobilnog prikaza.
Idea (one sentence): Posebna mobilna traka odvaja poziv od sadržaja, ali troši previše prostora.
Live thing: Direktan telefonski poziv.
Layout words by section: postojeća stranica proizvoda=split / mobilni poziv=donja traka / laptop poziv=kompaktni plutajući element.
Scores: design 7 · usability 6 · creativity 6 · content 8 → overall 6.6; ograničeno na 6.0 zbog globalnog inspectora.
Caps applied: Postojeći globalni FAIL nalazi i prekrivanje mobilnog naslova trakom.
Top three problems (most visible first), each with the screenshot it shows in and the fix:
1. mobile-fold.jpg: donja traka skriva deo poslednjeg reda naslova; zameniti je manjim pozivom u uglu.
2. mobile-page-01.jpg: belo polje troši prostor u svakom delu stranice; ukloniti pozadinu i punu širinu trake.
3. mobile-page-01.jpg: broj nepotrebno širi stalnu mobilnu kontrolu; ostaviti jasnu akciju, a broj u pristupačnoj oznaci i kontakt sadržaju.

ROUND 3
Seen in one second: Fotografija i naslov proizvoda; mali poziv na telefonu, jasniji broj na laptopu.
Idea (one sentence): Isti kontakt dobija veličinu i hijerarhiju primerenu uređaju.
Live thing: Direktan telefonski poziv, bez zavisnosti od skripte.
Layout words by section: postojeća stranica proizvoda=split / mobilni poziv=kompaktna akcija / laptop poziv=dvoredni kontakt.
Scores: design 7 · usability 7 · creativity 6 · content 8 → overall 6.9; ograničeno na 6.0 za celu stranicu zbog 13 preostalih globalnih FAIL nalaza.
Caps applied: Postojeće osobine cele stranice van opsega komponente; nema tvrdnje o globalno završenom redizajnu.
Top three problems (most visible first), each with the screenshot it shows in and the fix:
1. mobile-fold.jpg: izvorni naziv proizvoda ostaje u tri reda; pripada budućoj doradi stranice, ne menja se ovim zadatkom.
2. tablet-fold.jpg: postojeće zaglavlje prelazi u dva reda; van opsega dugmeta.
3. desktop-page-01.jpg: plutajuća kontrola i dalje zauzima deo donjeg desnog ugla tokom skrolovanja; smanjena je površina, a svi delovi sadržaja ostaju dostupni skrolovanjem. Potpuno uklanjanje preklapanja zahtevalo bi promenu rasporeda stranice.

Finalni snimci: `.taste-skill/final-call/`. Funkcionalna evidencija: `reports/contact-check/results.json`.

## Stvarni prijem upita

Poslat je označen tehnički upit kroz javnu kontakt formu, oznaka MASKE-CONTACT-20261103. EmailJS je 3. novembra 2026. u 19:37:24 UTC vratio HTTP 200 i OK, a postojeća forma prikazala je poruku o uspešnom slanju. Vlasnik je nakon toga u razgovoru potvrdio: „Stigla je”. Time je potvrđen i stvarni prijem ovog test upita.

Prethodni automatizovani pokušaj nije dao potvrdu jer su prerenderovana polja popunjavana pre nego što je Angular povezao interaktivnu formu. Provera je ispravljena da sačeka pokretanje aplikacije i proveri aktivno dugme pre slanja. Read-only dijagnostika javne stranice nije našla JavaScript greške i potvrdila je validnu, aktivnu formu. Nije utvrđena greška javnog servisa na osnovu tog ranijeg pokušaja.

Nisu slane stvarne porudžbine. Uspeh i neuspeh checkout-a provereni su simulacijom i testovima. Novi izgled i poboljšana obrada slanja su u lokalnom projektu i produkcijskom build-u; nisu objavljeni na hosting.
