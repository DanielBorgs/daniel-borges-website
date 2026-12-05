// Compiles cv/cv.tex (LaTeX, needs pdflatex — MiKTeX or TeX Live) into:
//   public/daniel-borges-cv.pdf               → published on the site, no phone number
//   private/daniel-borges-cv-with-phone.pdf   → local only (gitignored), phone from CV_PHONE in .env
// If CV_COPY_DIR is set in .env, the private CV is also copied there as "CV - Daniel Borges.pdf".
//
// Usage: npm run cv
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));

function compile(outFile, phone) {
  const build = mkdtempSync(join(tmpdir(), 'cv-'));
  // \cvphone is only defined for the private builds; cv.tex checks \ifdefined\cvphone.
  const preamble = phone ? `\\def\\cvphone{${phone.replace(/[\\{}]/g, '')}}` : '';
  try {
    execFileSync(
      'pdflatex',
      ['-interaction=nonstopmode', '-halt-on-error', `-output-directory=${build}`, '-jobname=cv', `${preamble}\\input{cv.tex}`],
      { cwd: join(root, 'cv'), stdio: 'pipe' },
    );
  } catch (err) {
    console.error(err.stdout?.toString().split('\n').slice(-30).join('\n'));
    throw new Error('pdflatex failed (log above)');
  }
  mkdirSync(dirname(outFile), { recursive: true });
  copyFileSync(join(build, 'cv.pdf'), outFile);
  rmSync(build, { recursive: true, force: true });
  console.log(`✓ ${outFile.replace(root, '.')}`);
}

compile(join(root, 'public', 'daniel-borges-cv.pdf'));

const phone = process.env.CV_PHONE;
if (phone) {
  compile(join(root, 'private', 'daniel-borges-cv-with-phone.pdf'), phone);

  // Optional extra copies of the private CVs (e.g. a folder on the Desktop), from CV_COPY_DIR in .env.
  const copyDir = process.env.CV_COPY_DIR;
  if (copyDir) {
    mkdirSync(copyDir, { recursive: true });
    for (const [src, dest] of [
      ['daniel-borges-cv-with-phone.pdf', 'CV - Daniel Borges.pdf'],
    ]) {
      copyFileSync(join(root, 'private', src), join(copyDir, dest));
      console.log(`✓ ${join(copyDir, dest)}`);
    }
  }
} else console.warn('! CV_PHONE not set in .env, so the private CV with phone number was skipped.');
