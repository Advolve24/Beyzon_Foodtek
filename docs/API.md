# Beyzon Foodtek API

Base URL: `http://localhost:5000/api`. JSON requests use `Content-Type: application/json`. Errors return `{ "error": "message" }` with 400 (validation), 401 (authentication), 404, 409 (duplicate/reference conflict), 413 or 429 as appropriate. The health endpoint is `GET /health` (503 when MongoDB is unavailable).

## Authentication

- `POST /auth/login`: `{ "email": "admin@example.com", "password": "..." }` → `{ token, admin: { id, fullName, email } }`. JWT expires after eight hours; login is limited to ten attempts per fifteen minutes per source IP.
- `GET /auth/me`: authenticated administrator profile.
- `POST /auth/logout`: revokes all existing tokens for that administrator by incrementing their token version.

Every `/admin/*` endpoint requires `Authorization: Bearer <token>`. Next.js admin requests use `/api/backend/admin/*`; the server adds the JWT from its HttpOnly cookie. Mutating proxy requests require an exact same-origin Origin header. Admin creation is CLI-only: `npm run seed:admin --workspace=backend`. The login `email` field accepts an email address or administrator username. Bootstrap passwords must be 10–72 bytes and are bcrypt-hashed with cost 12. Explicitly update the configured account with `npm run seed:admin --workspace=backend -- --update-password`; existing sessions for that account are revoked. There is no public registration endpoint.

## Standard admin CRUD

Resources: `enquiries`, `projects`, `services`, `productCategories`, `clients`, `teamMembers`, `jobs`, `jobApplications`, `blogs`, `blogCategories`.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/admin/:resource` | `{ data: [...], pagination: { page, limit, total, pages } }` |
| GET | `/admin/:resource/:id` | `{ data: record }` |
| POST | `/admin/:resource` | Creates a record, 201 `{ data: record }` |
| PATCH | `/admin/:resource/:id` | Updates supplied fields, 200 `{ data: record }` |
| DELETE | `/admin/:resource/:id` | 204; rejects deletion when another record references it |

Query parameters: `search`, `status`, `page` (default 1), `limit` (default 12, max 100), `from`/`to` ISO timestamps for createdAt, and applicable `enquiryType`, `memberType`, `jobId`, `categoryId`, `featuredOnHomepage=true`. Search escapes regex syntax. Ordered resources sort by displayOrder, then creation time and ID; other resources sort newest first.

All resources have `_id`, `createdAt` and `updatedAt`. Slugs are generated on creation and uniquified with numeric suffixes; existing slugs remain stable unless explicitly submitted. Unknown/read-only fields are rejected. POST/PATCH uses the fields below; do not send populated companion fields, `_id`, timestamps, `__v`, calculated counts or generated business IDs.

| Resource | Writable fields |
| --- | --- |
| enquiries | fullName*, companyName, email*, mobileNumber*, enquiryType, referenceId, message*, status, adminRemarks |
| projects | title*, slug, clientName*, brandName, clientLogo, location, productCategoryTitle, productCategories[], productsHandled[{name*, image}], projectScope[string], additionalInformation[{label*, value*}], thumbnailImage, bannerImage, galleryImages[], isFeatured, isPublished |
| services | serviceName*, slug, subtitle, thumbnailImage, bannerImage, introduction, ctaButtonText, displayOrder, status, sections[], metaTitle, metaDescription |
| productCategories | name*, slug, shortDescription, thumbnailImage, bannerImage, products[{_id, name*, image}], relatedServices[], brochure, isPublished |
| clients | clientName*, cities[], country*, clientLogo, status, displayOrder, isVisible |
| teamMembers | fullName*, profileImage, designation*, memberType, qualification, experience, biography, status |
| jobs | jobTitle*, slug, department*, location*, employmentType*, experienceRequired, qualification, jobDescription, status |
| jobApplications | jobId*, fullName*, email*, mobileNumber*, experience, resume*, message, status, adminRemarks |
| blogs | title*, slug, categoryId*, authorName*, featuredImage, shortDescription, content, publishDate, featuredOnHomepage, status, metaTitle, metaDescription |
| blogCategories | categoryName*, slug, status |

`*` = required. Image fields accept only previously uploaded `/uploads/<uuid>.(jpg|png|webp)` paths. Empty image strings are allowed. `resume` accepts the opaque filename returned by the resume upload endpoint; the API never exposes that filename in application responses. Existing application updates may omit resume. Experience fields are strings. General enquiries must not have a reference. Other enquiry references, when provided, must match their Service/Product Portfolio/Project collection.

Statuses:

- enquiries: New / Contacted / In Progress / Closed. Types: General / Service / Product Portfolio / Project.
- projects and productCategories: `isPublished` boolean, default false. Projects also support `isFeatured`, default false.
- services and blogs: Published / Draft.
- clients: Completed / Ongoing / Hold; visibility is independent.
- teamMembers and blogCategories: Active / Inactive. Member type: founding_member / team_member.
- jobs: Open / Closed / Draft.
- jobApplications: New / Under Review / Shortlisted / Selected / Rejected.

## Service sections

`sections` is an ordered array. Each section has `type`, `heading`, and optional `hidden` (default false). Layouts:

- `scope`: description, image, scopeHeading, items[{title, description, icon}].
- `approach`: description, backgroundImage.
- `journey`: steps[{name, icon}].
- `supporting`: relatedServices[] (existing service IDs).
- `cta`: description, backgroundImage, buttonText.

Reorder the array to change page order. Public APIs omit hidden sections and resolve supporting services against published content. Rich text fields use an allowlist of paragraph/heading/emphasis/list/link HTML tags, with safe URL schemes and no scripts, inline event handlers or styles.

## Derived data and export

- `GET /admin/dashboard`: `{ counts, recentEnquiries, projects, jobs }`. Counts include enquiries, newEnquiries, projects, services, productCategories, productsHandled, clients, teamMembers, jobs, openJobs, jobApplications, blogs and publishedBlogs. Published blog counts exclude future publish dates.
- `GET /admin/enquiries/export`: CSV with the same search/status/type/date filters as the list endpoint. CSV escapes quotes and guards formula prefixes.
- Projects retain freely editable `clientName`, `productsHandled` and custom `productCategoryTitle`. Their `productCategories` contains IDs; `categoryDetails` contains resolved categories. Public category joins return only published categories. Project detail responses include up to six automatically matched published `relatedProjects`, excluding the current record.
- Job responses include computed `applicantCount`.
- Product count is `products.length`; no product count is persisted and there is no separate Products collection. Dashboard totals aggregate embedded arrays. Additional counts include `publishedCategories`, `draftCategories`, `publishedProjects`, `draftProjects`, and `featuredProjects`.
- Application responses include `job` and `resumeUrl`; no public applications read API exists.

## Uploads

Send multipart form data with one `file` field:

- `POST /admin/uploads/image`: JPG/PNG/WebP, max 5 MB, max 40 million input pixels. Decoded/re-encoded, resized within 4000×4000, metadata stripped. Returns `{ url: "/uploads/<uuid>.png" }`. SVG is rejected. Files are served from `/uploads/*` on the API origin.
- `POST /admin/uploads/resume` or `POST /public/uploads/resume`: PDF, max 10 MB. Returns `{ filename: "<uuid>.pdf" }`. Public uploads are rate limited.
- `POST /admin/uploads/brochure`: authenticated PDF upload, max 10 MB; uses the existing PDF validation/storage pipeline and returns `{ url: "/uploads/<uuid>.pdf" }`. Brochures are public attachments; private resumes remain in separate storage.
- `GET /admin/jobApplications/:id/resume`: authenticated download, `Cache-Control: no-store`, attachment disposition. Resumes are not publicly served and an uploaded resume cannot be reused for multiple applications.

## Public endpoints

`GET /public/:resource` and `GET /public/:resource/:idOrSlug` support services, projects, productCategories, clients, teamMembers, jobs, blogs and blogCategories. The list envelope and pagination match admin APIs. Public visibility constraints cannot be overridden by a status query:

- Published services/projects/product categories.
- Visible clients and active team members/categories.
- Open jobs.
- Published blogs with publishDate at or before the request time.

`memberType=founding_member` supplies leadership sections. `featuredOnHomepage=true` supplies featured projects/articles. Public project/client and related-content joins respect visibility; hidden service sections are excluded.

`POST /public/enquiries` accepts only fullName, companyName, email, mobileNumber, enquiryType, referenceId, message. `POST /public/applications` accepts only jobId, fullName, email, mobileNumber, experience, resume, message. Status defaults to New; callers cannot set remarks/status. Applications require an open job and uploaded private PDF. Success returns 201 `{ data: { _id, enquiryId or applicationId } }` without exposing submitted personal information. Business IDs use twelve uppercase hexadecimal characters derived from UUIDs with EQ-/APP- prefixes. Public submissions are limited to twenty per hour per source IP.

There are no Settings APIs, Settings model or separate products collection. The old Next.js `/api/data` endpoint returns 410 and never reads/writes legacy fixture data.

## Portfolio and project publication

Both modules support incomplete drafts using `isPublished: false`, while retaining the required category name or project title/client name. To publish a category, supply `thumbnailImage`. To publish a project, supply a thumbnail, at least one valid category ID, and a non-empty `projectScope`. Every embedded product requires a name. File paths must point to existing uploads. `bannerImage` falls back to the thumbnail in API responses. PATCH preserves files and arrays omitted from the request; an empty string or array explicitly removes them.

Project `productsHandled` supports up to 500 embedded `{ name, image }` items. Images are optional and use the existing image upload endpoint. Text-only string arrays from older records or API clients remain accepted and are exposed as name/image pairs; no migration is required. Each uploaded image stays paired with its item when reordered or renamed, and the frontend slider prioritizes that image over a matching Product Portfolio image.

Use `status=Published|Draft` or `isPublished=true|false` on admin listings. Projects additionally support `category=<ProductCategory ObjectId>` and `isFeatured=true`. These lists sort by updated date, then creation date and ID. Public requests always enforce `isPublished: true`; query strings cannot expose drafts. Related category/service IDs are validated on every save, and referenced categories/services cannot be deleted until unlinked. Enquiry reference IDs remain compatible.

Obsolete project fields (including manual related projects/services, individual product references, descriptions, pipeline/deadline/owner/progress/challenge/feedback fields) are not writable. See the root README for the explicit, backed-up legacy migration.
