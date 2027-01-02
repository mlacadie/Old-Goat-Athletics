# Roadmap

> **Status: planned, not implemented.** This describes where the site is going. Nothing here gets built until a feature is explicitly picked up ("let's build **Group Pages**"). When it is, its section below is the spec. Terms are defined in [GLOSSARY.md](GLOSSARY.md).

## The vision

Old Goat Athletics becomes the home base for former college athletes' Groups. Anyone can browse Groups. Users sign in, add their own Group, and join others. Each Group has its own Group page: a public description for everyone, plus members-only Announcements, Events, and a Members list. Members get a Notification by email or text whenever their Group posts something.

## Features at a glance

Each feature has a short name. Use that name when we talk about building it. Each one has a matching GitHub issue, tracked on the [project board](https://github.com/users/mlacadie/projects/2). Everything is due **Jan 1, 2027** (milestone *Roadmap v1*).

| Issue | Feature | One-liner | Depends on | Status |
| - | --- | --- | --- | --- |
| #12 | **Next.js Migration** | Move from Vite on GitHub Pages to Next.js on Vercel, with no visible changes | – | Done |
| #13 | **TypeScript** | Convert the codebase to TypeScript (`strict`), with no behavior changes | Next.js Migration | Done |
| #1 | **Accounts** | Sign up, sign in, sign out, profile with contact info | Next.js Migration | Done |
| #65 | **Delete Account** | Users delete their own account from their Profile | Accounts | Done |
| #32 | **Clerk Production** | Move the live site's sign-in to a Clerk Production instance on a custom domain. **Needed before launch.** | Accounts | Planned |
| #2 | **Group Pages** | Each Group gets its own page, opened from its Group card | Next.js Migration | Done |
| #3 | **Add a Group** | Signed-in Users add their own Group to the directory | Accounts | Done |
| #30 | **Site Admin** | Old Goat staff can edit or delete any Group and see every Group's members-only content | Add a Group, Members-only Content | Done |
| #19 | **Group Approval** | A Site Admin approves new Groups before they're listed. **Needed before launch.** | Add a Group | Done |
| #20 | **Group Images** | Owners upload a Group image | Add a Group | Done |
| #38 | **Group Gallery** | Owners upload a small gallery of photos to preview their Group | Group Images | Done |
| #4 | **Joining** | Users join/leave Groups and become Members | Accounts, Group Pages | Done |
| #37 | **Private Groups** | Owners make a Group public (anyone joins) or private (invite or request to join) | Joining, Add a Group | Done |
| #5 | **Members-only Content** | Gate Announcements, Events, and the Members list behind membership | Joining | Done |
| #6 | **Announcements** | Group Owners post updates to their Group | Members-only Content | Done |
| #7 | **Events & Calendar** | Group Owners post Events; Group page shows upcoming ones | Members-only Content | Done |
| #39 | **Past Events** | Users browse the Events a Group has already held | Events & Calendar | Done |
| #8 | **Notifications** | Members get email for new Announcements and Events | Announcements or Events | Done |
| #9 | **Site Redesign** | Update Header and Home page for Visitors and signed-in Users | Accounts, Joining | Done |
| #10 | **Group View Redesign** | Redesign the Groups page and Group page for Members and Owners | Group Pages | Done |
| #11 | **Shopify Store** | Replace the Merch placeholder with a real store | – | Planned |

**Suggested build order:** Next.js Migration → TypeScript → Group Pages → Accounts → Add a Group → Site Admin → Group Approval (before launch) → Joining → Members-only Content → Private Groups → Announcements → Events & Calendar → Notifications. **Group View Redesign** and **Site Redesign** follow the features they depend on. **Shopify Store** can happen any time after the migration. **Clerk Production** must happen before launch.

When a feature ships, change its status here, close its issue, and remove the **(planned)** marker from its terms in the glossary.

---

## 0. Next.js Migration

**What it is:** Move the site from Vite + React Router on GitHub Pages to **Next.js (App Router) on Vercel** before building any features. This is a platform move only: the site should look and behave exactly as it does today.

- Existing pages become Next.js routes: `/`, `/groups`, `/contact`, plus a 404 page
- MUI, the theme in `src/theme.ts`, the fonts, all Sections, and `clubs.json` carry over
- React Router, the Vite config, and the GitHub Pages workflow are removed
- Vercel deploys `main` to production and gives every pull request a preview link

**Done when:** the live site runs on Vercel from Next.js, looks the same as before, and GitHub Pages is switched off.

## 0b. TypeScript

**What it is:** Convert every `.js`/`.jsx` file to `.ts`/`.tsx` with `strict` type checking, on its own branch and pull request after the Next.js Migration merges. No behavior or design changes.

- Types for Group data matching the data model below
- Typed theme, nav links, and component props

**Done when:** no JavaScript source files remain, the build type-checks with `strict`, and React Doctor scores 100/100.

---

## 1. Accounts

**What it is:** People can create an account and sign in. A signed-in person is a **User**; a signed-out one is a **Visitor**.

- Sign up collects an **email** (used for Notifications) and an optional first and last name. Users sign in with an email code, a password, or Google.
- **Phone numbers are deferred past the January release.** Notifications start email-only; texts come later (see **Notifications**).
- Sign in / sign out appears in the Header.
- A simple **profile** where a User edits their name, contact info, and Notification preferences.
- Everything browsable today stays browsable without an account.
- Users who set no name show as "Old Goat", never their email.

**Built with:** Clerk for sign-in and the profile, and a Neon Postgres `users` table kept in sync by a Clerk webhook (details in [ARCHITECTURE.md](ARCHITECTURE.md)).

**Done when:** a Visitor can sign up, sign out, sign back in, and edit their profile. The Header shows whether you're signed in.

## 1b. Clerk Production

**What it is:** The live site still signs people in through Clerk's **Development** instance, which isn't meant for production: it caps the number of Users, shows a "Development mode" badge, and uses a less strict session setup. Before launch, the live site moves to a Clerk **Production** instance on a custom domain. This matters more now that Site Admins can delete any Group.

- Pick a custom domain and add it to Vercel.
- Create the Clerk Production instance and add the DNS records it asks for.
- Google sign-in needs our own Google OAuth credentials in production (Development uses Clerk's shared ones).
- Production keys go in Vercel's **Production** environment only. Previews and local development keep the Development instance.
- Redo the Clerk setup in the Production instance: turn off **Allow users to delete their accounts** (see **Deleting an account** in [ARCHITECTURE.md](ARCHITECTURE.md)), the custom session token (`{ "metadata": "{{user.public_metadata}}" }`), each Site Admin's `{ "role": "admin" }`, and a webhook endpoint on the new domain with its own `CLERK_WEBHOOK_SIGNING_SECRET` (see [ARCHITECTURE.md](ARCHITECTURE.md)).
- **Open:** a Production instance starts with no Users, and Users there get new Clerk ids. Anyone who signed up on the live site so far would need to sign up again, and their `users` rows, Memberships, and Groups' `owner_id` would point at old ids. Do we start the live database fresh at launch, or move existing Users and Groups over to their new ids?

**Done when:** the live site runs on the custom domain with Clerk Production keys; sign-up, sign-in (email and Google), the webhook, and Site Admin access all work there; and previews still use the Development instance.

## 2. Group Pages

**What it is:** Every Group gets its own page at `/groups/:groupId` (e.g. `/groups/old-goat-track-club`), using the Group's existing `id` slug.

- The Group card's "Visit Site" button is removed. Cards get a **View Group** button that opens the Group page; the external website link moves onto the Group page. (Cards also get a **Join** button once **Joining** exists.)
- The Group page shows **public info**: name, sport, location, description, tags, and up to 3 **Group links** (website, socials). Links replace the old single `website` field.
- Every Group has a required Owner (`ownerId`). Existing Groups are owned by the Site Admin until claimed. The page works out the viewer's role (Visitor, User, Member, Owner) on the server so later features can add members-only content and Owner controls by role.
- Built from design **G** in [Groups Page Designs](https://claude.ai/artifact/V31KU4Zmjb31sPajZsLQ6d#artboard-GroupLinks), public parts only.
- The Group page has a navy hero across the top, with the Group image on its right side if one exists (from **Group Images**).
- Space is reserved for members-only content (filled in by later features).
- Unknown Group ids show a friendly "Group not found" page.

**Done when:** every Group on the Groups page has a working Group page you can link to directly.

## 3. Add a Group

**What it is:** Any User can add a Group. The person who adds it becomes its **Group Owner**.

- An "Add your Group" button on the Groups page. Visitors who click it are asked to sign in first.
- The form uses the same fields the Groups page already uses: name, sport, city, state, country, description, tags.
- The form prompts the Owner for up to 3 optional **Group links** (label + URL), such as the Group's website, Instagram, or Strava.
- **Sport** is picked from a set list of sports that we maintain, not typed in, so the Groups page's sport filter stays clean (no "Running" and "running" as separate pills). **Other** is always the last option in the list. The list lives in the code (e.g. `src/data/sports.ts`) and grows as new sports come up.
- The Group Owner can edit their Group's info and links later, from **Edit Group** on the Group page.
- New Groups appear on the Groups page with the existing ones, **right away**. Approval comes later with **Group Approval**.
- Group image uploads are split out into **Group Images**.
- The three Groups that were in `clubs.json` are test placeholders owned by `"site-admin"`. There is no claiming flow.

**Done when:** a User can add a Group, see it on the Groups page, open its Group page, and edit it.

## 3a. Site Admin

**What it is:** Old Goat Athletics staff (the site owner and 3 staff to start) get a **Site Admin** role so they can moderate Groups. This is the foundation **Group Approval** builds on.

- **Becoming a Site Admin:** `{ "role": "admin" }` in the User's Clerk **public metadata**, set by hand in the Clerk dashboard (separately for the Development and Production instances). Users can't edit their own public metadata. The role is added to the session token, so checking it needs no extra lookup, and it works the same on production, previews, and local dev (no per-Neon-branch data).
- **Being a Site Admin is not a Group role.** A Site Admin isn't a Member of every Group; they have extra powers on top of whatever their role in a Group is (Visitor, User, Member, Owner).
- **Edit any Group:** Site Admins see **Edit Group** on every Group card and Group page, and can save changes to any Group. The Owner stays the Owner.
- **Delete any Group:** Site Admins can delete a Group, after a confirmation. Its Memberships go with it. **Added later:** Group Owners can delete their own Group the same way, from its Edit Group page.
- **Members-only content:** Site Admins see every Group's members-only content without joining.
- **Admin page:** `/admin`, Site Admins only, lists every Group (name, Owner's display name, date added) with links to view, edit, or delete. **Group Approval** adds its pending queue here. Linked from the Header's avatar menu for Site Admins only.
- **Checked on the server:** the proxy protects `/admin`, and every page and server action checks the role again. Hiding buttons is never the protection.
- **Remove Members:** Site Admins can remove a Member from any Group (moderation). Removing someone works like Leave: their Membership and its Notifications end.
- **No contact info:** Site Admins don't see Users' emails on the site. The Clerk dashboard already shows them, and the site never shows contact info.
- **Placeholder Groups:** **decided:** the three placeholder Groups owned by the made-up `"site-admin"` id are deleted by a migration. Moving them to a real account wasn't possible in one migration, because Clerk user ids differ between the Development and Production instances. Staff add real Groups instead.

**Done when:** a User with the admin role can open `/admin`, edit and delete any Group, remove Members, and see any Group's members-only content; everyone else can't, even by calling the server actions directly; and no Group is owned by `"site-admin"`.

## 3b. Group Approval

**What it is:** Before the site goes live, a Site Admin approves new Groups so nobody can list just anything (spam, duplicates, junk).

- New Groups start as **pending**: hidden from the Groups page, but their Owner can see and edit them.
- A Site Admin sees pending Groups and approves or rejects each one.
- Site Admins come from **Site Admin**.
- **Decided:**
  - Groups that existed before Group Approval start approved. Only new Groups wait.
  - Editing an approved Group doesn't send it back for review. Revisit later if it's abused.
  - Rejected Groups are kept (status **rejected**), not deleted, so the Owner can see on their Group page that it wasn't approved. A Site Admin can still approve it later, or delete it from the Admin page.
  - Until **Notifications** exists, the Owner learns the outcome on their Group page and in My Groups. **Notifications** adds an email to the Owner when their Group is approved or rejected.

**Done when:** a Group added by a User only appears on the Groups page after a Site Admin approves it.

## 3c. Group Images

**What it is:** Group Owners upload an optional **Group image** when adding or editing a Group. It shows on the Group card and large on the right side of the Group page's hero. Without one, the card uses the default Group image (`public/logos/OGTC_OGoatG_KC.svg`) and the hero is plain navy.

- One image only: there is no separate Group banner.
- Stored in **Vercel Blob** (public store, `BLOB_READ_WRITE_TOKEN`).
- JPG, PNG, or WebP up to 10 MB, shrunk in the browser before uploading. No crop tool: images are cropped from the center to fit.
- No moderation step. Site Admins can replace or remove any Group's image from **Edit Group**.
- Replacing or removing an image deletes the old file.

**Done when:** an Owner can add, replace, and remove their Group's image, and it shows on the Group card and Group page.

## 3d. Group Gallery

**What it is:** Group Owners upload a few photos to a small **Group gallery** on their Group page, so Visitors and Users can get a feel for the Group before they join.

- The Owner adds, reorders, and removes up to 6 photos from the Group page. No captions.
- The Group page shows the gallery as a small grid or strip. Clicking a photo opens it larger.
- Site Admins can remove any Group's photos.
- Stored the same way as **Group Images** (**Vercel Blob**), with the same file types and size limit. Removing a photo deletes its file. A `group_photos` table holds group, URL, position, and created at.
- **Decided:** the gallery is public info, on private Groups too. Only the Owner adds photos. No moderation step. Photos are cropped from the center in the grid and shown whole when opened.

**Done when:** an Owner can add, reorder, and remove photos in their Group gallery, and the gallery shows on the Group page.

## 4. Joining

**What it is:** A User can **join** a Group and become a **Member**. Membership is per Group.

- A **Join** button on the Group page and on each Group card. Visitors are asked to sign in first.
- Members see a **Leave** button instead.
- Joining a Group also turns on its Notifications. Join and subscribe are the same action.
- A User can see the Groups they've joined, and the ones they own, in **My Groups** on their profile, filtered by All / Owned / Joined.
- **Decided:** anyone can join instantly (no Owner approval). The Group Owner counts as a Member by owning the Group, with no separate Membership. Leave takes effect right away, without a confirmation. No member counts are shown.

**Done when:** a User can join and leave Groups, and the Group page reflects whether they're a Member.

## 4b. Private Groups

**What it is:** Group Owners choose whether their Group is **public** or **private**. Planned for the January release.

- **Public** (the default, and what every existing Group becomes): anyone can join instantly, as in **Joining**.
- **Private:** Users can't join directly. They become Members by either:
  - **Invite:** the Owner invites someone, and they become a Member when they accept.
  - **Request to join:** a User asks to join from the Group page or Group card, and the Owner approves or declines.
- The Owner picks public or private when adding a Group and can change it later from **Edit Group**.
- A `visibility` (public / private) column on `groups`, plus storage for pending invites and join requests.
- The Group page and Group card show **Request to join** (or **Requested**) instead of **Join** for private Groups.
- The Owner sees pending requests and approves or declines each one. Site Admins can manage requests and invites on any Group.
- **Checked on the server:** joining a private Group without an accepted invite or approved request is refused, even by calling the server action directly.
- **Decided:**
  - Private Groups stay listed on the Groups page with their public info, marked **Private**. Their card's **Join** (or **Requested**) just opens the Group page, where non-members request to join. On the Group page, non-members see the hero and About row, then, below the divider, only a big lock, "This is a private Group", and **Request to join** (no locked placeholders of the cards). Sending a request shows a small "Request sent" message.
  - Owners invite with a shareable **invite link** (the Group page plus a secret token), copied from the card under Members on the Group page. Anyone who opens it can **Accept invite**; Visitors sign in first. **Reset link** makes old links stop working.
  - Requests and invites don't expire. A declined User can request again, and a User can cancel their own request (click **Requested**).
  - Only the Owner picks public or private; a Site Admin editing someone else's Group leaves it unchanged. Site Admins can approve and decline requests and reset the invite link on any private Group.
  - Switching a private Group to public drops its pending requests (those Users can then join themselves) and its invite link.
  - The Owner gets an email about each request (see **Notifications**).
  - Leaving a private Group asks first, since getting back in takes a new invite or request.

**Done when:** an Owner can make their Group private; Users can only join it through an accepted invite or an approved request; and public Groups work exactly as they do today.

## 5. Members-only Content

**What it is:** Parts of the Group page that only Members can see.

- Members-only content: **Announcements**, **Events / Calendar**, **Members list**.
- Visitors and non-member Users see the public info plus a prompt to sign in or join where that content would be.
- Enforced on the server: members-only data is never sent to non-members. Hiding it in the UI is not enough.
- The **Members list** shows each Member's display name (not contact info).
- **Decided:** built from design **G**. Members see Next up, Latest Announcements, the Calendar, and the Members list (avatars plus **See all**, a dialog of display names). Non-members see the join prompt in place of Next up and locked, grayed-out placeholders of the other cards, with no counts. Members can't hide themselves from the list. Next up, Announcements, and the Calendar's Events show empty states until **Announcements** and **Events & Calendar** fill them through the same server-side gate.

**Done when:** a non-member cannot get members-only content by any means, and a Member sees all of it.

## 6. Announcements

**What it is:** Posts from a Group to its Members: news, updates, reminders.

- The Group Owner writes an Announcement (title + body) from the Group page.
- Members see Announcements newest first on the Group page.
- The Owner can edit or delete their Announcements.
- Posting an Announcement triggers a Notification (once **Notifications** exists).

- **Decided:** built from design **A** on the [posting options canvas](https://claude.ai/artifact/K4jp36hoZfdYRekrKrrUUz#artboard-Main). **New Announcement** beside the Latest Announcements heading slides the form open above the list; Edit turns a card into the same form, and Delete asks first. Site Admins can post, edit, and delete too; Members can't (no co-admins for now). The page loads 5 Announcements, and past that the list scrolls inside its own box and loads 5 more each time it nears the end. Announcements are deleted 6 months after they're posted (hidden at once, removed by a daily job).

**Done when:** an Owner can post, edit, and delete Announcements, and Members see them.

## 7. Events & Calendar

**What it is:** Things happening on a date: workouts, races, socials.

- An Event has a title, date, start time (optional end time), optional location, and description.
- The Group page shows **upcoming Events** as a list and/or **Calendar**. Past Events drop off or move to a "past" view.
- The Owner can edit or cancel Events.
- Creating, changing, or cancelling an Event triggers a Notification (once **Notifications** exists).

- **Decided:** built from design **D** on the [posting options canvas](https://claude.ai/artifact/K4jp36hoZfdYRekrKrrUUz#artboard-EventDialog). **Add an Event** beside the next two weeks (and in the Calendar dialog) and **Edit Event** on Next up open the Event form in a dialog. The Owner (and Site Admins) can cancel an Event, which keeps it listed and marked cancelled (and can be undone), or delete it for good. Past Events came later with **Past Events**. Dates and times are the Group's local time, with no time zone. No repeating Events, RSVPs, or reminders for now.

**Done when:** an Owner can manage Events, and Members see upcoming Events on the Group page.

## 7b. Past Events

**What it is:** A place to see the Events a Group has already held: past workouts, races, and socials. **Events & Calendar** shows only upcoming Events. This is its "past" view.

- A **Past Events** list for each Group, newest first, with each Event's title, date, and location.
- Opened from the Group page (a **Past Events** link under upcoming Events, or a tab). The Calendar still marks past days that had Events.
- Cancelled Events are left out or clearly marked.
- Checked on the server like other Events: only people who can see the Group's Events get past ones.
- **Decided:** no separate page or list. Past Events show where upcoming ones do: the **Calendar** steps back into past months, and the **next two weeks** get arrows to step two weeks back or forward (with **Today** to return). Past Events never go in **Next up**: hovering one (or tapping it on a phone) shows its details in a tooltip. Members-only, like upcoming Events. The page loads the 200 newest past Events. Cancelled ones stay, marked cancelled. Past Events can't be edited, since Edit Event is on Next up.

**Done when:** a User who can see a Group's Events can browse its past Events, newest first.

## 8. Notifications

**What it is:** Messages sent to Members when their Group posts something.

- Sent for: new Announcements, new Events, and Event changes or cancellations.
- Also emails a Group Owner when a Site Admin approves or rejects their new Group (see **Group Approval**, which shows it only on the Group page until then). Once that email exists, decide whether rejected Groups should be deleted instead of kept.
- **Channels:** email and text (SMS), using contact info from the User's profile.
- Users pick their channel(s) in their profile. Text requires a phone number and explicit opt-in.
- Every Notification links back to the Group page.
- Every email has an unsubscribe link, and texts support STOP.

**Decided:**
- **Email only** for the January release, through **Resend**. Texts come later: they need phone numbers, opt-in, and carrier registration.
- Members can **mute** one Group. No digest or per-Group channel.
- Event edits send a Notification only for a new date, time, or location. Edits to Announcements send nothing.
- Owners of private Groups also get an email about each Request to join.
- Rejected Groups are still kept, not deleted, so the Owner can see what happened.
- **Before launch:** emailing Users needs a custom domain verified in Resend (shared with **Clerk Production**).

**Done when:** a Member reliably gets a Notification on their chosen channel when their Group posts, and can turn Notifications off.

## 9. Site Redesign

**What it is:** Update the overall site, especially the **Header** and **Home page**, so it fits the new features and works for both Visitors and signed-in Users.

- Header: Sign in / Sign up for Visitors; profile, My Groups, and Sign out for Users
- Hero buttons may change to "Join a Group" / "Add your Group"
- Community section could feature real Groups instead of one external link
- Merch section changes once the **Shopify Store** exists
- Decide whether signed-in Users get a different Home page (their Groups, upcoming Events, recent Announcements)

**Done when:** the Header and Home page design covers Visitors and Users, and is built.

**Closed:** the Header and Home page stay as they are built today.

## 10. Group View Redesign

**What it is:** Redesign the **Groups page** and the **Group page** so they hold up once Groups have Members, Announcements, and Events.

- Group cards: Group image (or default), View Group and Join buttons, member count, next Event, "Joined" badge; search alongside sport/state filters; works with many Groups
- "Add your Group" on the Groups page, which asks Visitors to sign in first
- The Groups page layout from design A is built (see [ARCHITECTURE.md](ARCHITECTURE.md)); its View Group, Join, and Add your Group buttons get wired up by **Group Pages**, **Joining**, and **Add a Group**
- Design directions to choose from (photo cards, directory list, badge cards, plus the Group page banner): [Groups Page Designs](https://claude.ai/artifact/V31KU4Zmjb31sPajZsLQ6d)
- Group page: design **C1** is chosen and built, replacing design G: a navy hero with the Group image on its right side (full-width navy without one), the About row with tag chips and Group links as a short list, then for Members the **next two weeks** above a ticket-shaped **Next up**, Announcements in one panel, and the Members list in two columns with the Member count by its heading; the month **Calendar** opens in a dialog. Non-members get one join prompt in place of the members-only area. Owner controls sit beside the parts they change (Add an Event by the strip, New Announcement by Announcements, Edit Group in the hero), so the Owner toolbar strip from design G is dropped. The Groups page keeps its current layout
- Group page: clear split between public info and members-only content; placement of Join / Leave and the sign in / join prompt
- Owner-only controls (edit Group, post Announcement, add Event) that don't clutter the Member view

**Done when:** both pages are designed and built for Visitors, Members, and Group Owners.

## 11. Shopify Store

**What it is:** Sell Old Goat Athletics merch through Shopify, replacing the "In the works" Merch placeholder.

- Either link out to the Shopify storefront, or show products on the site (Buy Button / Storefront API)
- Checkout always happens through Shopify
- Possibly a "Shop" link in the Header

**Done when:** a Visitor can find merch from the site and buy it.

---

## Data model (conceptual)

The things the site will need to store, whatever technology we pick:

```
User ──< Membership >── Group
                          │
                          ├──< Announcement
                          └──< Event
Group ── owner ──> User
Notification ──> User (recipient), Announcement | Event (source)
```

| Entity | Key fields |
| --- | --- |
| **User** | id, display name, email, phone (optional), notification preferences, created at |
| **Group** | id (slug), name, sport, city, state, country, description, tags, visibility (public / private), invite token (private Groups only), links (up to 3, each label + URL), image (optional), owner (User, required), created at |
| **Join request** | user, group, requested at. Stored in the `join_requests` table: at most one pending per User and Group. Approving makes a Membership; declining deletes it. |
| **Membership** | user, group, joined at. Stored in the `memberships` table. The Owner has no Membership (ownership is `Group.owner`); a role column (e.g. co-admins) may come later. |
| **Announcement** | id, group, author, title, body, created at, edited at. Stored in the `announcements` table. |
| **Event** | id, group, author, title, description, location (optional), date, start time, end time (optional), cancelled, created/updated at. Stored in the `events` table, in the Group's local time. |
| **Notification** | id, recipient, source (Announcement/Event), channel, sent at, status |

Groups are stored in the `groups` table (see [ARCHITECTURE.md](ARCHITECTURE.md)). `image` is optional; Groups without one use the default Group image.

## Technical direction

Today the site is a static Vite app on GitHub Pages (see [ARCHITECTURE.md](ARCHITECTURE.md)).

**Decided:** move to **Next.js (App Router) hosted on Vercel** (see **Next.js Migration**). Next.js lets server code live in the same project: pages rendered on the server, server-side data access, API routes, and scheduled jobs.

From **Accounts** onward we also need:

- **Authentication**: user accounts and sessions.
- **A database** for the entities above.
- **Server-side access control** for members-only content, enforced in Next.js server code and/or database rules.
- **Email and SMS delivery** for Notifications.

**Decided with Accounts:** **Clerk** for authentication and **Neon** Postgres (with Drizzle ORM) for the database, both through the Vercel Marketplace. Group images are stored in **Vercel Blob** (decided with **Group Images**).

**Decided with Notifications:** **Resend** for email. No SMS service chosen yet.

## Open questions

Decide these before or while building the feature in brackets.

1. ~~**[Joining]** Can anyone join instantly, or does the Group Owner approve requests?~~ Instantly. Owner approval can be added later if Groups need it.
2. ~~**[Announcements / Events]** Can only the Owner post, or can they promote Members to co-admins?~~ Only the Owner (and Site Admins) for now. Co-admins can come later, as a role on Membership.
3. ~~**[Add a Group]** Do new Groups appear immediately, or does a Site Admin approve them first?~~ Immediately for now. Site Admin approval is required before launch (**Group Approval**), which also handles duplicates and spam.
4. ~~**[Add a Group]** The Groups already in `clubs.json` have no Owner. Are they claimed by someone, owned by a Site Admin, or left read-only?~~ They are test placeholders owned by `"site-admin"`. No claiming flow is needed.
5. ~~**[Accounts]** What happens to a Group if its Owner leaves or deletes their account? Can ownership transfer?~~ Owners delete their Groups before they can delete their account. If staff delete the account in Clerk instead, the Group stays and the Admin page marks it **No Owner**. Ownership can't transfer yet; it could come later.
6. ~~**[Accounts]** Is the phone number required, optional, or only asked for if the User wants texts?~~ Not collected for the January release. Revisit with **Notifications** when texts are added.
7. ~~**[Notifications]** Can Members choose a channel per Group, mute a Group, or get a digest instead of every post?~~ They can mute a Group. No digest or per-Group channel for now.
8. ~~**[Members-only Content]** Can a Member hide themselves from the Members list?~~ No, not for now. Add a setting later if Members ask for one.
9. ~~**[Members-only Content]** Should non-members see a teaser, e.g. "3 upcoming Events, join to see"?~~ No counts. They see the join prompt and locked, grayed-out placeholders of the cards instead.
10. ~~**[Events & Calendar]** Do Events need recurring schedules, RSVPs, or reminder Notifications before they start?~~ Not for the January release. Revisit after launch.
11. ~~**[Next.js Migration]** Is there a custom domain to move?~~ No domain yet; the site uses its Vercel URL for now.
12. **[Shopify Store]** Does the Shopify store already exist? Link out or show products on the site? Do Members get perks?
13. **[Site Redesign]** Should signed-in Users get a different Home page?
14. ~~**[Group Images]** Where are uploaded Group images stored, and what are the limits (file types, max size, crop or aspect ratio)? Do they need moderation?~~ Vercel Blob. JPG, PNG, or WebP up to 10 MB, cropped from the center to fit. No moderation step; Site Admins can remove any image.
