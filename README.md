# ZH Invites
3D digital invitation maker by The ZH Creative.
- `site/` public website (landing, editor, invite viewer) served by the Cloudflare Worker `zh-invites`
- `admin/` private admin page served by the Worker `zh-invites-admin`
- `supabase/schema.sql` database tables (prefix `inv_`)


## ZH Files (rule of the owner, 2026-12-24)
The owner keeps all project links and APKs in his ZH Files app. New APKs in the `app-latest` release are found by themselves. After a website link change update his list too.

## Added 2026-12-28
- Invites: 1 minute start from a ready sample (`quick()` in create.html), "Made with ZH Invites" footer, sitemap, `site/more.js` (reviews and one reminder mail, also used by the other shops).
- Reviews: tables `zh_reviews`; RPC `review_send` (paid orders only, checked in the database), `review_list`, owner `sa_reviews` / `sa_review`. No invented reviews, bad ones are shown too.
- Reminder: `zh_reminders`, edge function `zh-remind`, cron every hour. One mail, only when the customer typed the address and asked for it; stop link inside.
- ZH Seller: page before login, first steps and posters with QR (`seller/start.js`). "No correct verification" now gives the seller a name and phone form (`seller_fix_send`); the admin sees before / now and approves (edge function `seller-fix` changes the login mail first).
