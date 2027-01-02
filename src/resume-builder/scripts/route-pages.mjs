// The site is served as static files, so every Resume Builder route needs its own
// index.html. Each one is a copy of the built app shell; the router picks the page.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../resume-builder');
const shell = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
for (const route of ['jobs', 'apply', 'applications', 'recruiter', 'sign-in']) {
  fs.mkdirSync(path.join(out, route), { recursive: true });
  fs.writeFileSync(path.join(out, route, 'index.html'), shell);
}
console.log('route pages written');
