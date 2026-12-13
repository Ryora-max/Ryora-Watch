// batch 29 verify: xoxo pixel marks, toast voxel, golden hour
const Database = require('libsql');
const db = new Database('data/couple.db');
const u = db.prepare("SELECT token FROM users WHERE name='Sky' AND pair_id='577ffae0983e3370'").get();
if (!u) { console.log('NO TOKEN'); process.exit(1); }
console.log(u.token);
process.exit(0);
