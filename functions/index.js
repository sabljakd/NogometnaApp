/**
 * Firebase Functions — password protected teams
 */

const { setGlobalOptions } = require("firebase-functions");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const {
  getFirestore,
  FieldValue,
} = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const bcrypt = require("bcryptjs");

setGlobalOptions({ maxInstances: 10 });
initializeApp();

const db = getFirestore();

exports.setTeamPassword = onCall(async (request) => {
  const uid = request.auth?.uid;
  const { teamId, password } = request.data || {};

  if (!uid) {
    throw new HttpsError("unauthenticated", "Moraš biti prijavljen.");
  }

  if (!teamId || typeof teamId !== "string") {
    throw new HttpsError("invalid-argument", "Nedostaje teamId.");
  }

  if (!password || typeof password !== "string" || password.length < 4) {
    throw new HttpsError("invalid-argument", "Lozinka mora imati barem 4 znaka.");
  }

  const teamRef = db.doc(`teams/${teamId}`);
  const teamSnap = await teamRef.get();

  if (!teamSnap.exists) {
    throw new HttpsError("not-found", "Tim ne postoji.");
  }

  const team = teamSnap.data();

  if (team.ownerUid !== uid) {
    throw new HttpsError("permission-denied", "Nisi vlasnik tima.");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await teamRef.set(
    {
      passwordEnabled: true,
      passwordHash,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  if (team.slug) {
    await db.doc(`slugs/${team.slug}`).set(
      {
        teamName: team.name || "",
        visibility: team.visibility || "public",
        passwordEnabled: true,
      },
      { merge: true }
    );
  }

  return { ok: true };
});

exports.removeTeamPassword = onCall(async (request) => {
  const uid = request.auth?.uid;
  const { teamId } = request.data || {};

  if (!uid) {
    throw new HttpsError("unauthenticated", "Moraš biti prijavljen.");
  }

  if (!teamId || typeof teamId !== "string") {
    throw new HttpsError("invalid-argument", "Nedostaje teamId.");
  }

  const teamRef = db.doc(`teams/${teamId}`);
  const teamSnap = await teamRef.get();

  if (!teamSnap.exists) {
    throw new HttpsError("not-found", "Tim ne postoji.");
  }

  const team = teamSnap.data();

  if (team.ownerUid !== uid) {
    throw new HttpsError("permission-denied", "Nisi vlasnik tima.");
  }

  await teamRef.set(
    {
      passwordEnabled: false,
      passwordHash: null,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  if (team.slug) {
    await db.doc(`slugs/${team.slug}`).set(
      {
        teamName: team.name || "",
        visibility: team.visibility || "public",
        passwordEnabled: false,
      },
      { merge: true }
    );
  }

  return { ok: true };
});

exports.createInvitedPlayer = onCall(async (request) => {
  const callerUid = request.auth?.uid;
  const { teamId, displayName, email, password } = request.data || {};

  if (!callerUid) {
    throw new HttpsError("unauthenticated", "Moraš biti prijavljen.");
  }
  if (!teamId || !displayName || !email || !password) {
    throw new HttpsError("invalid-argument", "Nedostaju obavezna polja.");
  }
  if (typeof password !== "string" || password.length < 6) {
    throw new HttpsError("invalid-argument", "Lozinka mora imati barem 6 znakova.");
  }

  const teamSnap = await db.doc(`teams/${teamId}`).get();
  if (!teamSnap.exists) {
    throw new HttpsError("not-found", "Tim ne postoji.");
  }
  const team = teamSnap.data();
  const isOwner = team.ownerUid === callerUid;
  const isManager = Array.isArray(team.managerUids) && team.managerUids.includes(callerUid);
  if (!isOwner && !isManager) {
    throw new HttpsError("permission-denied", "Nisi vlasnik niti urednik tima.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const memberId = normalizedEmail.replace(/\//g, "_");

  let newUser;
  try {
    newUser = await getAuth().createUser({
      email: normalizedEmail,
      password,
      displayName: displayName.trim(),
    });
  } catch (err) {
    if (err.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "Korisnik s tim emailom već postoji.");
    }
    throw new HttpsError("internal", err.message);
  }

  await db.doc(`users/${newUser.uid}`).set({
    uid: newUser.uid,
    email: normalizedEmail,
    displayName: displayName.trim(),
    needsPasswordChange: true,
    createdAt: FieldValue.serverTimestamp(),
  });

  await db.doc(`teams/${teamId}/members/${memberId}`).set({
    email: normalizedEmail,
    displayName: displayName.trim(),
    role: "player",
    uid: newUser.uid,
    claimed: true,
    invitedAt: FieldValue.serverTimestamp(),
    claimedAt: FieldValue.serverTimestamp(),
    createdBy: callerUid,
    goals: 0,
    assists: 0,
    matchesPlayed: 0,
    stats: {},
    removed: false,
  });

  return { ok: true, uid: newUser.uid };
});

exports.unlockTeam = onCall(async (request) => {
  const uid = request.auth?.uid;
  const { slug, password } = request.data || {};

  if (!uid) {
    throw new HttpsError("unauthenticated", "Moraš biti prijavljen.");
  }

  if (!slug || typeof slug !== "string") {
    throw new HttpsError("invalid-argument", "Nedostaje slug.");
  }

  if (!password || typeof password !== "string") {
    throw new HttpsError("invalid-argument", "Nedostaje lozinka.");
  }

  const slugRef = db.doc(`slugs/${slug}`);
  const slugSnap = await slugRef.get();

  if (!slugSnap.exists) {
    throw new HttpsError("not-found", "Slug ne postoji.");
  }

  const slugData = slugSnap.data();
  const teamId = slugData.teamId;

  if (!teamId) {
    throw new HttpsError("failed-precondition", "Slug nema teamId.");
  }

  const teamRef = db.doc(`teams/${teamId}`);
  const teamSnap = await teamRef.get();

  if (!teamSnap.exists) {
    throw new HttpsError("not-found", "Tim ne postoji.");
  }

  const team = teamSnap.data();

  if (team.visibility !== "private") {
    return { ok: true, alreadyAccessible: true };
  }

  if (!team.passwordEnabled || !team.passwordHash) {
    throw new HttpsError("failed-precondition", "Tim nema uključenu lozinku.");
  }

  const isCorrect = await bcrypt.compare(password, team.passwordHash);

  if (!isCorrect) {
    throw new HttpsError("permission-denied", "Pogrešna lozinka.");
  }

  await db.doc(`teams/${teamId}/members/${uid}`).set(
    {
      uid,
      grantedBy: "password",
      grantedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { ok: true };
});