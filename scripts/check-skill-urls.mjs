// Checks the `online:` pointers in skills/*/SKILL.md against the routes the
// site build actually produced, read from _build/html/sitemap.xml.
//
// check-skills.mjs already checks each URL's slug against the chapter file
// name, but that rule is a reimplementation of MyST's slugging: if MyST changes
// how it slugs, or a rename slips past the rule, that check stays green and a
// dead URL ships to everyone who installed the skill instead of cloning the
// repo. This one compares against ground truth, so it needs a build — it runs
// in the `html` CI job, after `make html`, not in the plain-node test job.
//
//   node scripts/check-skill-urls.mjs [sitemap.xml]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sitemapPath = process.argv[2] ?? path.join(repoRoot, '_build', 'html', 'sitemap.xml');

if (!fs.existsSync(sitemapPath)) {
  console.error(`no sitemap at ${sitemapPath} — run \`make html\` first, or pass its path.`);
  process.exit(2);
}

// The sitemap's host is a build-time placeholder (http://pre.render/...), so
// compare paths only.
const routes = new Set(
  [...fs.readFileSync(sitemapPath, 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)]
    .map((m) => m[1].replace(/^https?:\/\/[^/]+/, '').replace(/\/$/, '') || '/'),
);

const skillsDir = path.join(repoRoot, 'skills');
const problems = [];
let checked = 0;

for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const file = path.join(skillsDir, entry.name, 'SKILL.md');
  if (!fs.existsSync(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const m of new Set([...text.matchAll(/https:\/\/snnbook\.net(\/topics\/[a-z0-9-]+)/g)].map((m) => m[1]))) {
    checked++;
    if (!routes.has(m)) {
      problems.push(`skills/${entry.name}: ${m} is not a route in the built site (${routes.size} routes). Renamed chapter, or MyST slugs it differently?`);
    }
  }
}

if (problems.length) {
  console.error(`${problems.length} problem(s):\n\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(`${checked} skill chapter URL(s) resolve to routes in the built site.`);
