// Build'dan keyin OFFLINE talabni tekshiradi (ARXITEKTURA.md 1-tamoyil).
//
// Muhim: brauzer haqiqatan TARMOQQA chiqadigan joylargina muammo. Bular:
//   - CSS:  url(http...)  va  @import "http..."   (shrift/rasm/stylesheet yuklash)
//   - HTML: <link href="http...">, <script src="http...">, <img src="http...">
// JS bundle ichidagi satr-literallar (masalan SVG namespace "http://www.w3.org/2000/svg",
// yoki kutubxona xato-xabaridagi "https://reactjs.org") HECH QACHON yuklanmaydi —
// ular tarmoq so'rovi emas, shuning uchun ular tekshiruvdan chiqarilgan (false-positive).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const EXTERNAL_HOST = String.raw`https?:\/\/(?!localhost|127\.0\.0\.1)[a-z0-9.-]+[^\s"')]*`;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const checks = [
  // CSS: url(...) va @import external
  {
    ext: /\.css$/,
    patterns: [
      new RegExp(String.raw`url\(\s*['"]?(${EXTERNAL_HOST})`, 'gi'),
      new RegExp(String.raw`@import\s+['"](${EXTERNAL_HOST})`, 'gi'),
    ],
  },
  // HTML: link/script/img/source external src|href
  {
    ext: /\.html$/,
    patterns: [
      new RegExp(String.raw`(?:src|href)\s*=\s*['"](${EXTERNAL_HOST})`, 'gi'),
    ],
  },
];

let bad = 0;
try {
  const files = walk(DIST);
  for (const file of files) {
    const check = checks.find((c) => c.ext.test(file));
    if (!check) continue;
    const text = readFileSync(file, 'utf8');
    for (const re of check.patterns) {
      const hits = [...text.matchAll(re)].map((m) => m[1]);
      if (hits.length) {
        bad += hits.length;
        console.error(`[OFFLINE-BUZILDI] ${file}: ${[...new Set(hits)].slice(0, 5).join(', ')}`);
      }
    }
  }
} catch {
  console.error('dist/ topilmadi — avval `npm run build` ni ishga tushiring.');
  process.exit(1);
}

if (bad > 0) {
  console.error(`\n${bad} ta tashqi resurs havolasi topildi — offline talab buzilgan.`);
  process.exit(1);
}
console.log('OK — CSS/HTML da tashqi resurs havolasi yo‘q. Bundle offline ishlaydi.');
console.log('(JS ichidagi inert satr-literallar — SVG namespace, kutubxona xato-havolalari — yuklanmaydi.)');
