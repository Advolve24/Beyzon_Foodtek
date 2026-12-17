This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Admin-managed Projects pages

`/projects` and `/projects/[slug]` use the published Projects and Product Portfolio APIs. The listing supports live category filters and pagination; unpublished projects return 404 on their detail URL.

Project title, client name/logo, brand, location, scope, additional information and gallery come from Admin → Projects. Project thumbnails supply listing cards. Each Products handled item accepts freely editable text and an optional image upload directly in the project form. The slider displays that uploaded image with its text. Items without their own image can still use a matching product image from a linked Product Portfolio category; unmatched names remain visible as text cards. Existing text-only items remain supported without a database migration.

The header/footer reuse the existing `/brand/Beyzon_logo.png` artwork. The shared hero and CTA reuse the admin plant artwork at `/images/projects-plant.png`. Local Montserrat fonts and their license are included in `public/fonts`. Project-specific components and styles leave other public pages unchanged. The existing project enquiry form remains available under **Discuss this project**.

Build with `npm run build --workspace=frontend`. The browser checks in `admin/tests/public-projects.spec.ts` create published and draft records through the real admin API in an isolated test database, exercise filters/pagination/carousels, verify updates and mobile layouts, and clean up through the existing browser-test harness.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
