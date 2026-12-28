# Project implementation rules

- Serve Scout Lite as an isolated static directory with its own scoped styles and scripts; this keeps the existing compiled site and backend untouched.
- Bundle the npm QR library locally for Scout Lite, with no external QR service or visitor data storage; QR generation must remain entirely in the browser.
- Use the development static server's extensionless history fallback for preview routes; preserve real static files and missing-asset 404s so direct React page visits work without hiding asset errors.