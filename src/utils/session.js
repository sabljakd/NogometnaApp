// Zna li ovaj preglednik za prijavljenog korisnika? Prijavu i dalje vodi
// Firebase; ovdje samo gledamo postoji li njegov zapis, da posjetitelj koji
// nije prijavljen odmah vidi naslovnu, bez čekanja da se učita cijela aplikacija.

let active = false;

export const setSessionActive = (value) => {
  active = value;
};

export const hasSession = () => {
  if (active) return true;
  try {
    return Object.keys(window.localStorage).some((key) => key.startsWith('firebase:authUser:'));
  } catch (e) {
    return false;
  }
};
