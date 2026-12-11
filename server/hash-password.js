#!/usr/bin/env node
/**
 * Pembuat hash password admin.
 *   npm run hash
 * atau:
 *   node server/hash-password.js "passwordSaya"
 *
 * Hasilnya ditempel ke ADMIN_PASS_HASH di server/.env
 */
const readline = require('readline');
const bcrypt = require('bcryptjs');

function emit(pass) {
  if (!pass || pass.length < 8) {
    console.error('\n✗ Password minimal 8 karakter.\n');
    process.exit(1);
  }
  const hash = bcrypt.hashSync(pass, 12);
  console.log('\n✓ Tempel baris berikut ke server/.env :\n');
  console.log('ADMIN_PASS_HASH=' + hash);
  console.log('\nIngat: password asli tidak disimpan di mana pun.\n');
}

const arg = process.argv[2];
if (arg) {
  emit(arg);
} else {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise((res) => rl.question(q, res));
  (async () => {
    const p1 = await ask('Password admin baru: ');
    const p2 = await ask('Ulangi password      : ');
    rl.close();
    if (p1 !== p2) {
      console.error('\n✗ Password tidak sama.\n');
      process.exit(1);
    }
    emit(p1);
  })();
}
