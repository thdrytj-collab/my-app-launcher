// 원본앱/ 안의 HTML을 비밀번호로 잠가서 apps/ 에 같은 폴더 구조로 넣어줌
// 사용: node lock.mjs   (또는 앱 잠그기.bat 더블클릭)
// 비밀번호는 실행할 때 입력하거나 환경변수 STATICRYPT_PASSWORD 로 전달
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, '원본앱');
const OUT = join(ROOT, 'apps');

function walk(d){ return readdirSync(d).flatMap(n=>{ const p=join(d,n); return statSync(p).isDirectory()?walk(p):(/\.html?$/i.test(n)?[p]:[]); }); }
function ask(q){ return new Promise(r=>{ const rl=createInterface({input:process.stdin,output:process.stdout}); rl.question(q,a=>{ rl.close(); r(a); }); }); }

if(!existsSync(SRC)){ console.log('원본앱 폴더가 없어요.'); process.exit(1); }
const files = walk(SRC);
if(!files.length){ console.log('원본앱 폴더에 HTML 파일이 없어요.'); process.exit(0); }

let pw = process.env.STATICRYPT_PASSWORD;
if(!pw){
  pw = await ask('잠금 비밀번호 (12자 이상 추천): ');
  const pw2 = await ask('한 번 더 입력: ');
  if(pw !== pw2){ console.log('두 비밀번호가 달라요. 다시 실행해주세요.'); process.exit(1); }
}
if(pw.length < 8){ console.log('비밀번호가 너무 짧아요. 8자 이상으로 해주세요.'); process.exit(1); }

const opts = [
  '--short', '--remember', '30', '-c', '.staticrypt.json',
  '--template-title', '잠긴 앱',
  '--template-instructions', '선생님 비밀번호를 입력하세요',
  '--template-button', '열기',
  '--template-placeholder', '비밀번호',
  '--template-remember', '이 기기에서 기억하기 (30일)',
  '--template-error', '비밀번호가 달라요',
  '--template-color-primary', '#2F3B33',
  '--template-color-secondary', '#FBF9F2'
];

// staticrypt를 node_modules에 설치해두고 셸 없이 node로 직접 실행
// (셸을 거치면 경로의 띄어쓰기·비밀번호 특수문자가 깨짐)
const CLI = join(ROOT, 'node_modules', 'staticrypt', 'cli', 'index.js');
if(!existsSync(CLI)){
  console.log('잠금 도구 설치 중... (처음 한 번만)');
  spawnSync('npm', ['install', '--no-audit', '--no-fund'], { stdio: 'inherit', shell: true, cwd: ROOT });
  if(!existsSync(CLI)){ console.log('잠금 도구 설치 실패. 인터넷 연결을 확인해주세요.'); process.exit(1); }
}

let ok = 0;
for(const f of files){
  const rel = relative(SRC, f);
  const outDir = join(OUT, dirname(rel));
  mkdirSync(outDir, { recursive: true });
  const r = spawnSync(process.execPath, [CLI, f, '-p', pw, '-d', outDir, ...opts],
    { stdio: 'inherit', cwd: ROOT });
  if(r.status === 0){ ok++; console.log('🔒', rel); } else console.log('❌ 실패:', rel);
}
console.log(`\n${ok}/${files.length}개 잠금 완료 → apps 폴더에 저장됐어요.`);
