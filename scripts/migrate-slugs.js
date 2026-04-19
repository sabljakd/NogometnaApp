/* eslint-disable no-console */
// ============================================================
// migrate-slugs.js — JEDNOKRATNA migracija prije prvog deploya
// novih firestore.rules.
//
// Za svaki postojeći dokument u kolekciji `teams`:
//   1. Normalizira legacy vlasništvo: ako postoji ownerId a nema
//      ownerUid, kopira ownerId -> ownerUid.
//   2. Osigurava da tim ima `slug` polje (ako nema, koristi docId
//      kao fallback slug).
//   3. Upisuje `slugs/{slug}` lookup dokument s { teamId, ownerUid,
//      createdAt } ako ne postoji.
//
// Idempotentno — sigurno je pokrenuti više puta.
//
// USAGE:
//   1. npm install --save-dev firebase-admin
//   2. Skini service account key iz Firebase Console ->
//      Project Settings -> Service accounts -> Generate new private key.
//      Spremi kao sa-key.json u root projekta (NEMOJ commit-ati).
//   3. Pokreni:
//        node scripts/migrate-slugs.js --key=./sa-key.json --dry-run
//        node scripts/migrate-slugs.js --key=./sa-key.json
//
//   Alternativno (Linux/Mac s env-varom):
//        GOOGLE_APPLICATION_CREDENTIALS=./sa-key.json node scripts/migrate-slugs.js
// ============================================================

const path = require('path');
const admin = require('firebase-admin');

const DRY_RUN = process.argv.includes('--dry-run');

// Pokupi --key=... argument ako postoji.
const keyArg = process.argv.find((a) => a.startsWith('--key='));
const keyPath = keyArg
  ? keyArg.slice('--key='.length)
  : process.env.GOOGLE_APPLICATION_CREDENTIALS;

if (!keyPath) {
  console.error(
    '❌ Ne znam gdje je service account key.\n' +
      '   Pokreni s:  node scripts/migrate-slugs.js --key=./sa-key.json\n' +
      '   Skini ga iz Firebase Console -> Project Settings ->\n' +
      '   Service accounts -> Generate new private key.'
  );
  process.exit(1);
}

let serviceAccount;
try {
  serviceAccount = require(path.resolve(keyPath));
} catch (e) {
  console.error(`❌ Ne mogu učitati key file "${keyPath}":`, e.message);
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

const log = (...args) => console.log(DRY_RUN ? '[dry-run]' : '[write]', ...args);

async function migrate() {
  console.log(`\n🔧 Migracija slugs registry${DRY_RUN ? ' (DRY RUN)' : ''}\n`);

  const teamsSnap = await db.collection('teams').get();
  console.log(`Pronađeno ${teamsSnap.size} timova.\n`);

  let teamsPatched = 0;
  let slugsCreated = 0;
  let slugsSkipped = 0;
  let teamsWithoutOwner = 0;

  for (const teamDoc of teamsSnap.docs) {
    const teamId = teamDoc.id;
    const data = teamDoc.data();

    // --- 1. Normaliziraj ownerId -> ownerUid ---
    const teamPatch = {};
    let effectiveOwnerUid = data.ownerUid;

    if (!data.ownerUid && data.ownerId) {
      teamPatch.ownerUid = data.ownerId;
      effectiveOwnerUid = data.ownerId;
      log(`team ${teamId}: ownerId -> ownerUid (${data.ownerId})`);
    }

    // --- 2. Osiguraj slug polje ---
    const effectiveSlug = data.slug || teamId;
    if (!data.slug) {
      teamPatch.slug = effectiveSlug;
      log(`team ${teamId}: nema slug polja, koristim docId kao slug "${effectiveSlug}"`);
    }

    if (Object.keys(teamPatch).length > 0) {
      if (!DRY_RUN) {
        await teamDoc.ref.set(teamPatch, { merge: true });
      }
      teamsPatched++;
    }

    if (!effectiveOwnerUid) {
      console.warn(
        `⚠ team ${teamId} ("${effectiveSlug}") nema ownerUid — slug doc NEĆE biti kreiran. ` +
          `Postavi ownerUid ručno i ponovi migraciju.`
      );
      teamsWithoutOwner++;
      continue;
    }

    // --- 3. slugs/{slug} registry zapis ---
    const slugRef = db.collection('slugs').doc(effectiveSlug);
    const slugSnap = await slugRef.get();

    if (slugSnap.exists) {
      const existing = slugSnap.data();
      if (existing.teamId !== teamId) {
        console.warn(
          `⚠ KOLIZIJA: slugs/${effectiveSlug} već pokazuje na teamId=${existing.teamId}, ` +
            `ali tim ${teamId} također ima taj slug. Razriješi ručno.`
        );
      } else {
        slugsSkipped++;
      }
      continue;
    }

    const slugDoc = {
      teamId,
      ownerUid: effectiveOwnerUid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    log(`slugs/${effectiveSlug} -> teamId=${teamId}, ownerUid=${effectiveOwnerUid}`);

    if (!DRY_RUN) {
      await slugRef.set(slugDoc);
    }
    slugsCreated++;
  }

  console.log('\n📊 Rezultat:');
  console.log(`  Timova patched:              ${teamsPatched}`);
  console.log(`  slug docs kreirano:          ${slugsCreated}`);
  console.log(`  slug docs preskočeno (već postoji): ${slugsSkipped}`);
  console.log(`  Timova bez ownera (skipped): ${teamsWithoutOwner}`);
  console.log(DRY_RUN ? '\n(Dry run — ništa nije zapisano.)\n' : '\n✅ Gotovo.\n');
}

migrate().catch((err) => {
  console.error('❌ Migracija pala:', err);
  process.exit(1);
});
