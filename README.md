# VideoHub — Starter MVP

A bilingual (Bangla/English) responsive video-sharing UI built with Next.js App Router.
The current frontend is a **design prototype** with sample cards and demo interactions.
It does not yet save uploads, authenticate users, stream uploaded media, or provide a working admin backend.

## Requirements
- Node.js 20.9+
- npm
- Supabase project (for backend integration)

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Backend setup
1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
3. Run `supabase/schema.sql` in the Supabase SQL Editor.
4. Create **private** Storage buckets named `videos` and `thumbnails`.
5. Implement authenticated server routes for signed uploads, moderation, and playback URLs.
6. Add admin role assignment only through a trusted server-side process. Never allow users to self-assign admin.
7. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only; never prefix it with `NEXT_PUBLIC_`.

## Important production work still required
- Real Supabase auth and profile creation.
- Server-side upload endpoint with size/type checks, quotas, malware scanning where available, and signed URLs.
- Video transcoding to HLS (e.g. managed video processing provider) and signed playback.
- Admin dashboard protected by server-side role checks and audit logs.
- Moderation queue, copyright complaint/takedown flow, privacy and terms pages.
- Rate limits, CAPTCHA/anti-spam, backups, monitoring, and abuse response.
- Review hosting/storage provider terms and applicable local laws before launch.

## Suggested MVP limits
Start with a low upload cap (e.g. 100 MB per file), MP4/WebM only, short duration cap, and manual approval.
Treat these as configurable product limits, not a security boundary: enforce them server-side.
Supabase build environment configured.