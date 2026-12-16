const base = process.env.APP_URL || 'http://localhost:3000';

try {
  const res = await fetch(`${base}/api/snapshots`, { method: 'POST' });
  if (!res.ok) {
    console.error(`[${new Date().toISOString()}] L'application a répondu ${res.status} sur ${base}`);
    process.exit(1);
  }
  const data = await res.json();
  const updated = (data.updated || []).length;
  const errors = (data.errors || []).length;
  console.log(`[${new Date().toISOString()}] Instantané enregistré : ${updated} cours mis à jour, ${errors} échec(s).`);
  for (const e of data.errors || []) {
    console.error(`  - ${e.name} : ${e.error}`);
  }
} catch {
  console.error(
    `[${new Date().toISOString()}] Impossible de joindre l'application sur ${base}. Vérifiez qu'elle est démarrée (npm start) ou définissez APP_URL.`
  );
  process.exit(1);
}
