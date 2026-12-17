# Robin Innovations website

Build with Node 22.12+ or 24 and npm. Run `npm ci`, `npm test`, then `npm run build`.
Serve only `dist/` at the site root. The Vite build includes index.html,
experience-robin.html and showcase.html. Preserve those paths in Lovable and
serve the actual HTML files before any SPA fallback. Use HTTPS. No environment
variables, production accounts, server functions or database are required.

## Source and isolation

The website copy comes from robincarwynapp-droid/robin-v1.2,
branch website-readonly-showcase, commit f223a0e95af1437f1d9b581152928332defb6248.
The contractor dashboard, portal header, cards, schedule, calendar, RobIndex wheel,
message rendering and saved estimate views are adapted for read-only navigation.
The website entry in src/showcase.tsx guides visitors through these components.
The original demo fixtures use relative dates for Coming Up. The website supplies
complete fictional work hours and address fields. Sample records are frozen.
Scripted steps use disposable copies with Robin's pricing, scheduling, completion,
invoice and line-allocation functions. Closing the dialog removes the entire frame.
No backend client, storage provider, service worker or authenticated portal is included.
The frame's production CSP blocks connections and form submission.

## Regression

After building, serve dist on localhost port 4173 with `npm run preview`.
Run `python tests/browser.py` in an environment with Python Playwright and Chromium.
Set CHROMIUM to a system executable if needed. SHOWCASE_URL overrides the origin.
The check covers the tour, device image, menu, shortcuts, nine widgets, invoice,
reset, edit attempts, storage and requests at three viewport sizes.

Before release, verify the same routes on the configured HTTPS host, including
the direct Experience Robin URL and opening and closing the demo. Do not
configure production services or copy the original application's environment.
