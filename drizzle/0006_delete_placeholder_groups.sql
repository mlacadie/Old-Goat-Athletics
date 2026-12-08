-- The test Groups seeded by 0003 were owned by the made-up "site-admin" id, which isn't a real account.
-- Site Admins are real Users now (see docs/ROADMAP.md, Site Admin), so the placeholders go.
-- Their Memberships are deleted with them (on delete cascade).
DELETE FROM "groups" WHERE "owner_id" = 'site-admin';
