// 잠긴 앱 비밀번호가 맞는지 이 컴퓨터에서만 확인 (아무 데도 저장·전송 안 함)
// 사용: node check-password.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const cryptoEngine = require('./node_modules/staticrypt/lib/cryptoEngine.js');
const codec = require('./node_modules/staticrypt/lib/codec.js').init(cryptoEngine);

function walk(d){ return readdirSync(d).flatMap(n=>{ const p=join(d,n); return statSync(p).isDirectory()?walk(p):(/\.html?$/i.test(n)?[p]:[]); }); }
const file = walk(join(ROOT,'apps')).find(f => readFileSync(f,'utf8').includes('staticryptConfig = '));
if(!file){ console.log('잠긴 앱을 못 찾았어요.'); process.exit(1); }
const m = readFileSync(file,'utf8').match(/staticryptConfig = (\{[^\n]*\});/);
const cfg = JSON.parse(m[1]);
const msg = cfg.staticryptEncryptedMsgUniqueVariableName, salt = cfg.staticryptSaltUniqueVariableName;

async function test(pw){
  const h = await cryptoEngine.hashPassword(pw, salt);
  return (await codec.decode(msg, h, salt)).success;
}
const swapCase = s => [...s].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('');

const rl = createInterface({ input: process.stdin, output: process.stdout });
const pw = await new Promise(r => rl.question('확인할 비밀번호: ', a => { rl.close(); r(a); }));
console.log('');
if(await test(pw)){ console.log('✅ 맞아요! 이 비밀번호로 열려요. 브라우저에서 입력할 때 한/영, Caps Lock을 확인해보세요.'); process.exit(0); }
if(pw.trim() !== pw && await test(pw.trim())){ console.log('⚠️ 앞뒤 공백을 뺀 비밀번호로 잠겨 있어요.'); process.exit(0); }
if(await test(swapCase(pw))){ console.log('⚠️ 대소문자가 반대로 잠겨 있어요. (잠글 때 Caps Lock이 켜져 있었던 것 같아요)'); process.exit(0); }
console.log('❌ 이 비밀번호로는 안 열려요.');
console.log(`   입력한 글자 수: ${[...pw].length}자, 한글 포함: ${/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(pw) ? '예' : '아니요'}, 공백 포함: ${/\s/.test(pw) ? '예' : '아니요'}`);
