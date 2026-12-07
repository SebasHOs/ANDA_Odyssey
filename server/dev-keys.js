import { createECDH } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

const key = createECDH('prime256v1');
key.generateKeys();
mkdirSync('.anda-local',{recursive:true});
const data = {
  VAPID_PUBLIC_KEY:key.getPublicKey().toString('base64url'),
  VAPID_PRIVATE_KEY:key.getPrivateKey().toString('base64url')
};
try {
  writeFileSync('.anda-local/vapid.json',JSON.stringify(data),{ flag:'wx',mode:0o600 });
  console.log('Claves guardadas en .anda-local/vapid.json. Configura VAPID_SUBJECT en .env.local.');
} catch (err) {
  if (err.code !== 'EEXIST') throw err;
  console.log('Ya existen claves locales. Se conservó el par original.');
}
