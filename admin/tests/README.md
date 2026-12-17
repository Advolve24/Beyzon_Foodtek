# Browser integration test

Build both Next.js applications first with `npm run build` from the root. Then run `npx playwright test` from `admin`.

The test uses the installed Microsoft Edge browser (Playwright `msedge` channel), local MongoDB, and ports 5015, 3100 and 3101. These ports must be unused. It starts its own API and production Next.js servers. It uses a generated `beyzon_test_*` database and temporary upload directory, never the configured production database. API test credentials are disposable and defined only in the test helper.

The test covers login protection, actual client/project CRUD, product repeaters, service sections and ordering, public project rendering, public enquiry submission, status updates, filters, and mobile navigation. Screenshots are written to `admin/test-results`.

The browser helper owns the Next.js child processes directly and the global teardown stops the servers and drops its temporary database. If forcefully interrupted before teardown, remove only temporary `beyzon_test_*` databases and `beyzon-browser-*` directories created by this test. Never point the test at a production server. The normal backend HTTP integration suite also cleans up its database within its own process.
