# Beyzon Foodtek

Next.js 16 / React / Tailwind website and admin portal, with an Express 5 / Mongoose API.

## Run locally

1. Install Node.js 22+ and run `npm install` from this directory.
2. Copy `backend/.env.example` to `backend/.env`, `admin/.env.example` to `admin/.env.local`, and `frontend/.env.example` to `frontend/.env.local`.
3. Set your MongoDB URI, a random JWT secret (at least 32 characters), and administrator bootstrap credentials in `backend/.env`. Never commit these files. A local MongoDB server can use `mongodb://127.0.0.1:27017/beyzon_foodtek`.
4. Run `npm run seed:admin --workspace=backend`. This creates one bcrypt-hashed administrator and refuses to overwrite an existing account. Remove `ADMIN_PASSWORD` from the environment after bootstrap.
5. Run `npm run dev`. Website: http://localhost:3000, admin: http://localhost:3001, API: http://localhost:5000.

`API_URL` is the internal API address used by Next.js. `NEXT_PUBLIC_API_URL` is the browser-accessible API origin for images. Set both correctly before production builds. Admin JWTs are kept in HttpOnly, SameSite=Strict cookies and forwarded by the Next.js server; the browser never stores tokens in localStorage.

## Verification

- `npm run build` builds both Next.js applications and checks the backend entry points.
- `npm run lint --workspace=admin` and `npm run lint --workspace=frontend`.
- `npm test --workspace=backend` runs HTTP integration tests with real MongoDB. It creates a uniquely named `beyzon_test_*` database and temporary upload directory, and removes only those resources afterward. Set `TEST_MONGODB_URI` to use a different test MongoDB server. Tests never load the production `.env` file.
- Browser tests: see `admin/tests/README.md`.

## Content rules

The database collections are `admins`, `enquiries`, `projects`, `services`, `productCategories`, `clients`, `teamMembers`, `jobs`, `jobApplications`, `blogs`, and `blogCategories`. Products are embedded in product categories; their counts and job applicant counts are calculated by the server. Team members have no ordering field. Settings is an admin UI preview only, without persistence or API support.

The original project contained an empty Express backend, an unfinished file-based admin data layer, and the default Next.js website. The legacy data API now returns 410, and fixture records are no longer used. Existing MongoDB data and any legacy `.data/admin.json` are not modified or migrated automatically. No Settings page was present in the starting project; the Settings destination is a UI-only preview.

## Production

### Dynamic service pages

The service editor supports ordered, repeatable sections and compatible layouts defined in `shared/service-sections.json`. Every section has a stable ID and independent visibility. Items, categories, bullet points, steps, and selected references retain array order. Product Portfolio entries and supporting services are resolved from existing published records; self references are rejected. The banner is the only required image. All services render through the same `/services/[slug]` template with dynamic SEO metadata and the existing service enquiry form.

Legacy section types remain readable and editable without running a migration. To persist their normalized structure, run `npm run migrate:services --workspace=backend` first. This is a dry run. Review warnings, back up the database, pause writes, then run `npm run migrate:services --workspace=backend -- --apply`. Full original documents are archived in `serviceMigrationBackups` before compare-and-swap writes. IDs, slugs, timestamps, image paths, references, and legacy values are preserved; rerunning the command skips completed records. Missing legacy banners are reported for administrator review without unpublishing or deleting content.

Service tests include long content, repeated section types, more than thirty sections, compatible layout validation, hidden sections, populated references, safe migrations, all thirteen section layouts, keyboard navigation, light/dark themes, reduced motion, mobile overflow, and enquiry submission. Run `npx playwright test services.spec.ts` from `admin` after building both Next.js applications.

### Product Portfolio / Projects migration

Existing records must be migrated before using the new portfolio/project editor. The migration uses the existing backend configuration; it never changes environment files or credentials.

1. Take a database and upload-storage backup and pause API writes during the migration.
2. Run `npm run migrate:portfolio --workspace=backend` to validate all proposed conversions without writing anything. Review the counts, draft downgrades, and warnings.
3. Run `npm run migrate:portfolio --workspace=backend -- --apply` to apply the validated conversion, then run the dry-run again; the remaining conversion counts should be zero.
4. Restart the API and review migrated drafts in Product Portfolio and Projects. Add missing publishing information before publishing them.

The command preserves document IDs, existing valid slugs, timestamps, file paths, and enquiry reference IDs. It copies legacy `segments`, `Segments`, `productSegments`, or `productcategories` into `productCategories` without deleting the source collection. Every converted original document is retained in `portfolioMigrationBackups` under a source-and-ID key before replacement. Legacy category names/images/products and project titles/client references/images/scope are mapped to the new schema. Capacity/machinery/achievements become dynamic additional-information entries. Other obsolete data remains in the original-document backup. Missing category references are reported and excluded; records lacking publishing requirements become drafts. Legacy Segment enquiry types are renamed while retaining their references.

All conversions are validated before writes begin. ID collisions stop the operation, and snapshot comparisons prevent overwriting concurrent changes. The operation is repeatable after an interruption. Keep writes paused until it finishes. For rollback, stop writes and restore the database backup; `portfolioMigrationBackups.original` also preserves each converted document for individual recovery. No migration is run automatically at application startup.

Build with `npm run build`, then run each workspace's `start` script. Put the applications behind HTTPS and restrict CORS to the actual website/admin origins. Persist and back up MongoDB and the API's `storage` directory. Resumes must remain outside the public image directory. The API validates image MIME/signatures, decodes and re-encodes uploads, strips metadata, enforces size/pixel limits, and accepts only PDF resumes. Resume delivery requires a valid administrator JWT and forces attachment downloads.

Run a single API process: relationship-changing writes are serialized within that process to prevent delete/reference races. Horizontal API scaling requires database transactions on a replica set or a distributed write lock before enabling multiple writers. Configure `TRUST_PROXY` only to match your trusted reverse-proxy hop count; never blindly trust arbitrary forwarded headers. In multi-instance deployments replace process-local rate-limit stores with a shared store.

PDF validation checks signatures and size; no antivirus service is configured. If production policy requires malware scanning, scan/quarantine resumes before making them available to administrators. Unattached uploads are retained rather than deleting potentially referenced files; provision an operational retention/cleanup policy and backups.

See [API documentation](docs/API.md) for endpoints, payloads and visibility rules.
