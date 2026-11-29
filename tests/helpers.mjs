/** Open a page with the boot animation skipped, collecting script errors and CSP violations. */
export async function open(page, path) {
  const errors = [];
  await page.addInitScript(() => {
    sessionStorage.setItem('takes.booted', '1');
    document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP-VIOLATION ${e.violatedDirective} ${e.blockedURI}`));
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // Live numbers call public APIs that may rate-limit in CI; those failures are expected.
    if (m.type() === 'error' && !/favicon|Failed to load resource|api\.github|googleapis|stats/.test(m.text())) errors.push(m.text());
  });
  await page.goto(path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  return errors;
}
