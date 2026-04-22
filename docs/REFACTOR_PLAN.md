# Plan: Profile & Registration Refactor

Svrha: ovaj dokument je živa referenca za refaktor koji povezuje auth korisnike s
member slotovima u timovima, omogućuje multi-team profil, i jasno odvaja role
"vlasnik" i "igrač" bez dvije odvojene registracije.

---

## 1. Trenutno stanje — što ne radi

1. **Igrači koje vlasnik unese nemaju profil.** `AdminPanel.handleAddPlayer`
   sprema `teams/{teamId}/players/{autoId}` s poljem `name` (i ničim drugim što
   bi vezalo igrača za auth korisnika). Igrač se mora registrirati zasebno i
   nikad ne pronađe svoj slot.

2. **Profil je polomljen.** `Profile.js` čita
   `teams/{teamId}/players/{email}` — ali nijedan player dokument zapravo nema
   `email` kao ID. Komponenta praktički nikad ne pronađe igrača.

3. **Statistika je ime-bazirana, ne ID-bazirana.** Match dokumenti drže
   `teamA: [name1, name2]`, `teamB: [...]`, `stats: { [name]: { goals, assists } }`.
   Posljedice:
   - Rename igrača = bulk update svih utakmica (već postoji u
     `handleSavePlayerName`, ali to je krhko).
   - Dva igrača s istim imenom u istom timu su zabranjena (vlasnik dobiva
     "već postoji").
   - Stats nikad nisu povezani s konkretnim auth korisnikom.

4. **Nema koncepta "članstva".** Tko god zna URL slug (i password ako tim
   ima) može gledati. Tko god je registriran može teorijski pisati ako
   security rules to dopuštaju. Nema načina reći "ovaj user je igrač u ovom
   timu". `useIsTeamOwner` zna samo binarno: jesi li ownerUid ili ne.

5. **Rola se ne deklarira pri registraciji.** Svaki user koji se registrira
   dobiva globalni `players/{email}` zapis na root kolekciji koji se nigdje
   smisleno ne koristi.

6. **MyDashboard pokazuje samo timove gdje si owner.** Igrači nemaju
   ekvivalent "moji timovi".

---

## 2. Cilj

Nakon refaktora želimo da vrijedi sljedeće:

- Jedan tip user računa. Rola (owner / player) je **per-team odnos**, ne
  globalna oznaka korisnika.
- Vlasnik tima dodaje igrača s **imenom + emailom**. Slot postoji odmah, čak
  i prije nego što se igrač registrira ("shadow member").
- Kad se igrač registrira (ili se ulogira prvi put nakon što je dodan u tim),
  njegov auth `uid` se automatski spaja s tim slotom — slot postaje "claimed".
- Igrač može biti u više timova istovremeno. "Moj profil" je entry point koji
  lista sve njegove timove i daje per-team statistiku.
- Nema self-join-a: ulazak u tim ide isključivo preko email pozivnice koju je
  vlasnik unio.
- Statistika je dugoročno vezana za stable ID (`memberId`), ne za ime.
  Migracija s `name` na `memberId` ide postepeno, sa back-compat čitanjem
  oba.

---

## 3. Novi data model

### 3.1 `teams/{teamId}/members/{memberId}`

Glavna nova kolekcija. `memberId` je **stable ID koji vlasnik ne može
promijeniti** — najjednostavnije: lowercased email pri stvaranju (npr.
`pero.peric@example.com` → `pero.peric_example_com` ili samo
`pero.peric@example.com` sam za sebe — Firestore dopušta `@` i `.` u doc
ID-u). Email-as-ID ima prednost da je upit "ima li user X slot u ovom timu"
samo `getDoc(members/{userEmail.toLowerCase()})`.

Polja:

```
{
  email: string                  // normalizirano lowercase, immutable
  displayName: string            // ime koje vlasnik upisuje, mijenja se
  role: 'owner' | 'player'       // owner može biti samo jedan po timu
  uid: string | null             // popuni se na claim
  claimed: boolean               // true ako je auth user spojen
  invitedAt: timestamp
  claimedAt: timestamp | null
  createdBy: uid                 // tko je dodao člana
  // Stats su agregirane sirove vrijednosti — dnevni breakdown ostaje u
  // poljima 'stats' (mapa po datumu), kao i danas.
  goals: number
  assists: number
  matchesPlayed: number
  stats: { [yyyy_mm_dd]: { goals, assists, matchesPlayed } }
}
```

Postojeća `teams/{teamId}/players/{autoId}` kolekcija ostaje **netaknuta**
tijekom migracije i čitamo je kao fallback dok ne premigriramo sve.

### 3.2 `users/{uid}` (globalna)

```
{
  email: string                       // normalizirano lowercase
  displayName: string
  createdAt: timestamp
  // index timova (denormalizirano za brzi dashboard)
  memberOf: [
    { teamId, role, addedAt }         // sinkronizirano kroz functions ili
                                      // claim-flow-om
  ]
}
```

Postojeći `players/{email}` root dokument koji `Register.js` stvara —
**deprecated**, prestaje se zapisivati. Ostaje za backup.

### 3.3 `teams/{teamId}/matches/{matchId}` — back-compat

Tijekom migracije match dokumenti i dalje drže `teamA`/`teamB` kao liste
imena (postojeće). Dugoročno (Faza 6) prelazimo na

```
teamA: [{ memberId, name }]   // ime cached za prikaz starih utakmica
```

ili paralelno polje `teamAIds: [memberId, ...]`. Faza 6 može pričekati ako
ostatak prvih pet faza dovoljno odriješi sadašnje boli.

### 3.4 Indeksiranje "moji timovi" za igrača

Tri opcije:

A. **Denormalizirati** u `users/{uid}.memberOf` (najjednostavnije za read,
   zahtijeva sinkronizaciju pri svakom add/remove).

B. **Collection group query** nad `members` filtrirano po `uid == ...`
   (zahtijeva collection group index, ali nema sinkronizacije).

C. **Index dokumenti** u root `memberships/{uid}_{teamId}` (extra writes,
   čisti read).

Preporuka: **B (collection group query)** — manje pisanja, nema rizika
desinkronizacije. Trošak: jedan composite index.

---

## 4. Faze rada

Svaka faza mora ostaviti aplikaciju u radnom stanju (može se deploy-ati).
Označi `[x]` pri završetku.

### Faza 1 — Foundations (non-breaking)
- [ ] `src/utils/membership.js` — pure helperi:
      `normalizeEmail`, `memberIdFromEmail`, `addMember(teamId, {email, displayName, role})`,
      `claimMembership(uid, email)`, `getUserMemberships(uid)`,
      `getMemberByEmail(teamId, email)`.
- [ ] Unit testovi za normalizaciju i claim.
- [ ] Nema promjena u UI.

### Faza 2 — Registration claim flow
- [ ] `Register.js`: nakon successful signup, prestaje zapisivati globalni
      `players/{email}`. Umjesto toga zove `claimMembership(uid, email)` koja
      kroz collection group query nađe sve `members/{emailId}` zapise s tim
      emailom i postavi `uid` + `claimed: true` + `claimedAt`.
- [ ] Login hook (vjerojatno u `App.js`) na svaku promjenu user-a provjeri
      ima li `claimed === false` slotova s tim emailom — ako da, claim-aj.
      Ovo pokriva scenarij "user je registriran prije nego što ga je vlasnik
      dodao".
- [ ] Postojeći users i dalje rade (claim ne traži nikakvu staru polje).

### Faza 3 — AdminPanel: dodavanje igrača emailom
- [ ] Forma za dodavanje igrača dobiva drugo polje: `email` (required).
- [ ] Validacija: email format, ne postoji već u tom timu, ne udvaja se s
      ownerom (osim ako je owner sam sebe dodao kao igrača).
- [ ] `handleAddPlayer` piše u **`teams/{teamId}/members/{emailId}`**, ne više
      u `players`. Ime + email + role: 'player' + invited.
- [ ] UI prikazuje za svakog člana je li claimed (ima ikonu/badge "čeka da se
      registrira" za shadow članove).
- [ ] Stara lista `players` se i dalje čita za prikaz starih (legacy)
      članova dok ne migriraju.

### Faza 4 — Migracija postojećih players
- [ ] Skripta (može jednokratni admin gumb u `AdminPanel`): za svaki tim,
      za svakog `players/{autoId}` zapisa, vlasnik treba unijeti email
      (otvori se mali modal "navedi email za Pero Perić"). Po unosu →
      kopira se u `members/{emailId}`, briše stari iz `players`. Stats
      polja se prenose 1:1.
- [ ] Igrače za koje vlasnik ne zna email može označiti kao "no-email
      shadow" → ostaju u `members` s `email: null` i posebnim
      memberId-om (npr. `noemail_{slug}_{counter}`). Ne mogu se claim-ati
      ali sudjeluju u statistici.
- [ ] Migracija ne dira match dokumente (i dalje su ime-bazirani u Fazi 4).

### Faza 5 — Profile.js: multi-team support
- [ ] Postojeći `Profile.js` redizajn (već ga imamo) ostaje, ali sada čita iz
      `members/{memberId}` kolekcije (s back-compat fallbackom na `players`).
- [ ] Novi route `/moj-profil` (ili produžiti `MyDashboard`): collection group
      query za sve `members` gdje `uid == currentUser.uid`. Tabovi/lista po
      timu.
- [ ] Iz multi-team ekrana drill-down vodi na već poznati profil per-team
      URL.

### Faza 6 — Match references na memberId (opcionalno, najveći rizik)
- [ ] Pri zapisu nove utakmice (Schedule, MatchDetails) zapisivati uz `name`
      i `memberId`. Stari read kod radi i s name-only.
- [ ] Leaderboard uključuje matching i po memberId i po name.
- [ ] Naknadno: jednokratni migracijski script koji pretvara stare match
      dokumente.
- [ ] Tek nakon migracije se omogućuje da dva igrača imaju isto ime.

### Faza 7 — Firestore rules
- [ ] Vidi sekciju 5.

---

## 5. Firestore rules — promjene

Trenutno (pretpostavka, jer ih nismo otvorili) rules vjerojatno dopuštaju
read svima i write samo ownerUid-u tima. Treba dodati:

- `teams/{teamId}/members/{memberId}` read:
  - svatko ako je tim public,
  - lockirano ako je tim private + nije unlocked.
- `teams/{teamId}/members/{memberId}` write (create / update):
  - **owner** može sve,
  - **prijavljeni user** može sam sebi postaviti `uid` + `claimed: true`
    samo ako je `email == request.auth.token.email` i ako su ostala polja
    nepromijenjena (claim-only update).
- `users/{uid}` write: samo isti uid.
- Collection group query nad `members` traži composite index na `uid`.

Otvoreno pitanje: Firebase Auth ne stavlja `email` u token osim ako nije
verified. Ako se oslanjamo na to, mailovi moraju biti verificirani prije
claim-a — što je već slučaj jer `Register.js` šalje `sendEmailVerification`.

---

## 6. Što ostaje funkcionalno tokom migracije

- Postojeći ownerovi nastavljaju koristiti svoje timove bez prekida.
- Postojeći leaderboard radi (čita stari `players` + nove `members`).
- Stara registracija s emailom radi — samo se prestaje pisati u root
  `players/{email}`.
- Profile per email URL radi za bilo kojeg člana koji ima email u
  `members` ili u starom `players`.
- Match unos i prikaz se ne mijenja do Faze 6.

---

## 7. Open questions

1. **Ime kao memberId vs email kao memberId.** Email je stable, ime nije.
   Ali što ako igrač želi promijeniti email? Predlažem: memberId je
   email-at-creation, a polje `email` se može updateati (ipak je u
   istom dokumentu, ID ostaje). Alternativa: random uuid — čišće, ali
   skuplje za "imam li slot za ovaj email" upit.

2. **Što ako se registrira email koji nije ni u jednom timu?** Trenutno
   bi `Register.js` napravio root `players/{email}` zapis. Refaktor:
   user se registrira normalno, dobiva `users/{uid}` zapis, ali
   `memberOf` lista mu je prazna. Vidi prazan dashboard "još nisi ni u
   jednom timu". Vlasnik ga može naknadno dodati i claim će se uhvatiti
   na sljedećem login-u.

3. **Owner kao igrač.** Owner se često igra u svojim utakmicama. Treba
   li imati i `members/{ownerEmail}` slot s `role: 'player'` + biti
   `ownerUid`? Predlažem da: čim owner kreira tim, automatski se kreira
   members slot za njega s rolom 'owner' i može sam za sebe checkbox-om
   "i sam igram" da dobije player atribute. Default: igra.

4. **Brisanje člana.** Ako vlasnik makne igrača, što s njegovom
   povijesnom statistikom u utakmicama? Dosadašnji kod čuva — ime
   ostaje. Predlažem: soft delete (postavlja `removed: true`), nije
   vidljiv u rosteru ali ostaje u povijesnim utakmicama.

5. **Invite linkovi (zanemareno za sad)**. Ako kasnije zatreba, lako se
   dodaje uz `members` model: link nosi `teamId` + `inviteToken`,
   prijavljeni user koji ga otvori dobiva slot. Trenutno je out-of-scope
   jer si rekao "samo email invite".

---

## 8. Predloženi raspored

- Sad / sljedeći turn: **Faza 1** — helpers + tests. Nedestruktivno, brzo.
- Iduće sesije: Faze 2 i 3 (registration claim + admin panel email input).
- Nakon toga procjena: ide li migracija (Faza 4) sa shadow-no-email
  fallbackom ili strict cut.
- Faza 5 (multi-team profil) može doći nakon Faze 3 jer minimalno
  radi i bez Faze 4.
- Faza 6 (match references) se planira odvojeno — najveći rizik.

---

Dokument je živ. Statusi se updateaju checkbox-ima kako napreduješ.
