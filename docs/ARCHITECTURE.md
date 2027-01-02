# Architecture (current)

How the site works **today**. For planned changes see [ROADMAP.md](ROADMAP.md); for terms see [GLOSSARY.md](GLOSSARY.md).

## Stack

- **Next.js 16** (App Router) + **React 19**, written in **TypeScript** with `strict` type checking
- **MUI** (Material UI) for components, styled with the `sx` prop. Wired into Next.js with `@mui/material-nextjs` so styles are rendered on the server.
- **MUI X Date Pickers** (`@mui/x-date-pickers`, with `dayjs`) for the date and time fields in the Event form, so they match the site's theme in every browser.
- **Yarn 4** package manager, **Oxlint** for linting, **React Doctor** for React health checks
- **Hosting:** Vercel. Pushes to `main` deploy to production; every pull request gets a preview deployment.
- **Accounts:** Clerk (sign in, sign up, account data, sessions). Installed through the Vercel Marketplace.
- **Email:** Resend, for Notifications (see **Notifications**).
- **Image storage:** Vercel Blob, for Group images and Group gallery photos (see **Group images** and **Group gallery**).
- **Database:** Neon Postgres (via the Vercel Marketplace), queried with **Drizzle ORM** over Neon's HTTP driver.

Groups live in the database (see **Group data**). Pages that don't depend on the database or on who is viewing are prerendered as static HTML at build time; the Groups page, Group pages, account pages, and the Admin page are rendered per request.

## Routes

Each route is a folder under [src/app/](../src/app/). Every page is wrapped by [layout.tsx](../src/app/layout.tsx), which renders the Header, the page, and the Footer. [globals.css](../src/app/globals.css) makes `<main>` at least one full screen tall and stretches the page's last section to fill it, so the Footer stays below the fold on short pages. Pages don't need their own `minHeight`.

| Path | Files | Notes |
| --- | --- | --- |
| `/` | [app/page.tsx](../src/app/page.tsx) | Stacked Home page Sections from [components/home/](../src/components/home/). |
| `/groups` | [app/groups/page.tsx](../src/app/groups/page.tsx) | Rendered per request from the database (`listGroupsFor(userId)`), so a Group shows up as soon as it's approved. Only approved Groups are listed (see **Group Approval**). Each Group is sent to the browser as a `GroupListing`: no `ownerId`, just `isOwner`, `isMember`, and `hasRequested` for the viewer. Renders [components/groups/GroupsPage.tsx](../src/components/groups/GroupsPage.tsx): directory of Groups with search (name, sport, city, state by abbreviation, or by full name from three letters, tags), sport pills ([SportPills.tsx](../src/components/groups/SportPills.tsx): scrolls sideways with arrow buttons and edge fades once the pills overflow), and a state filter. Each Group is a [GroupCard.tsx](../src/components/groups/GroupCard.tsx); its "View Group" button opens the Group page. "Add your Group" opens `/groups/new`. Cards for the viewer's own Groups get a **Your Group** badge and an **Edit Group** button in place of Join; Groups they joined get a **Member** badge and **Leave** (see **Joining**). Private Groups get a **Private** badge, and for non-members **Join** (or **Requested**) is just a link to the Group page, where they request (see **Private Groups**). |
| `/groups/new` | [app/groups/new/page.tsx](../src/app/groups/new/page.tsx), [app/groups/actions.ts](../src/app/groups/actions.ts) | Signed-in Users only. The Add a Group form ([GroupForm.tsx](../src/components/groups/GroupForm.tsx)). The `addGroup` server action saves it with the User as Group Owner and opens the new Group page. New Groups start pending and aren't listed until a Site Admin approves them (see **Group Approval**). |
| `/groups/[groupId]/edit` | [app/groups/[groupId]/edit/page.tsx](../src/app/groups/[groupId]/edit/page.tsx) | Signed-in Users only. The same form, filled in, for the Group Owner or a Site Admin, opened from **Edit Group** on the Group page. Anyone else gets "Group not found". The `editGroup` server action checks again (`canEditGroup`) before saving. A Site Admin's edits leave the Owner unchanged, and the public / private choice is only shown to the Owner (`canSetVisibility`), so a Site Admin's edits leave that unchanged too. The Group's id never changes. |
| `/groups/[groupId]` | [app/groups/[groupId]/page.tsx](../src/app/groups/[groupId]/page.tsx), [not-found.tsx](../src/app/groups/[groupId]/not-found.tsx) | The Group page, one per Group, loaded with `getGroup(id)` and rendered per request because it checks who is viewing. A pending or rejected Group is "Group not found" (title included) to anyone but its Owner and Site Admins (`canSeeGroup`), who get [ApprovalNotice.tsx](../src/components/groups/ApprovalNotice.tsx) under the hero. Renders [GroupPage.tsx](../src/components/groups/GroupPage.tsx): [GroupHero.tsx](../src/components/groups/GroupHero.tsx) (Group image on the right side, or plain navy without one; sport and location, name, and [GroupActions.tsx](../src/components/groups/GroupActions.tsx): Join, a **Member** badge and Leave for Members, or a **Your Group** badge and **Edit Group** for the Owner; Site Admins who don't own the Group get Join or Leave plus **Edit Group**) an About row with the description and tags, and on the right [GroupLinks.tsx](../src/components/groups/GroupLinks.tsx) with the **Group gallery** under them (the row slides up out of the way with the chevron under it, [AboutDrawer.tsx](../src/components/groups/AboutDrawer.tsx), and is open again on every visit), then the members-only area (see **Members-only content**, **Announcements**, and **Events**), or on a private Group the private Group lock for non-members (see **Private Groups**). Reads `?invite=<token>` from invite links. Unknown ids show "Group not found". |
| `/sign-in`, `/sign-up` | [app/sign-in/[[...sign-in]]/page.tsx](../src/app/sign-in/[[...sign-in]]/page.tsx), [app/sign-up/[[...sign-up]]/page.tsx](../src/app/sign-up/[[...sign-up]]/page.tsx) | Clerk's `<SignIn>` / `<SignUp>` forms inside [AccountSection.tsx](../src/components/account/AccountSection.tsx). Catch-all folders because Clerk adds its own sub-steps (e.g. `/sign-in/factor-one`). |
| `/profile`, `/profile/security`, `/profile/groups`, `/profile/notifications` | [app/profile/layout.tsx](../src/app/profile/layout.tsx), each section's `page.tsx`, [actions.ts](../src/app/profile/actions.ts) | Signed-in Users only. The **Profile**: the layout syncs the `users` row and renders [ProfileShell.tsx](../src/components/account/ProfileShell.tsx), a side menu of the four sections (a sideways-scrolling row of buttons on phones) and Sign out. **Account** ([AccountSettings.tsx](../src/components/account/AccountSettings.tsx)): profile photo and name. **Sign-in & security** ([SecuritySettings.tsx](../src/components/account/SecuritySettings.tsx)): email ([EmailSettings.tsx](../src/components/account/EmailSettings.tsx), changed by entering a code sent to the new address), password ([PasswordSettings.tsx](../src/components/account/PasswordSettings.tsx)), Google ([GoogleSettings.tsx](../src/components/account/GoogleSettings.tsx)), and **Delete account** ([DeleteAccountSection.tsx](../src/components/account/DeleteAccountSection.tsx); see **Accounts**). **My Groups** ([MyGroups.tsx](../src/components/account/MyGroups.tsx)): the Groups the User owns or joined, from `listMyGroups()`, filterable by All / Owned / Joined. **Notifications** ([NotificationSettings.tsx](../src/components/account/NotificationSettings.tsx)): **Email me**, and a switch to mute each Group the User joined, saved by server actions. All our own UI: see **Accounts** for how it talks to Clerk. |
| `/admin` | [app/admin/page.tsx](../src/app/admin/page.tsx), [actions.ts](../src/app/admin/actions.ts) | Site Admins only (see **Site Admin**); anyone else gets a 404. Rendered per request from `listGroupsForAdmin()`. Renders [components/admin/AdminPage.tsx](../src/components/admin/AdminPage.tsx) and two [AdminGroupsTable.tsx](../src/components/admin/AdminGroupsTable.tsx)s: **Waiting for approval**, oldest first, with **View**, **Approve**, and **Reject** (see **Group Approval**), then **All Groups**, newest first (pending and rejected ones marked), with sport, location, Owner's display name, date added, and **View**, **Edit**, and **Delete** (asks first, then calls the `deleteGroupAsAdmin` server action). Not indexed by search engines. |
| `/api/webhooks/clerk` | [app/api/webhooks/clerk/route.ts](../src/app/api/webhooks/clerk/route.ts) | Clerk calls this on account create, update, and delete; keeps the `users` table in sync. |
| `/api/cron/delete-old-announcements` | [app/api/cron/delete-old-announcements/route.ts](../src/app/api/cron/delete-old-announcements/route.ts), [vercel.json](../vercel.json) | Vercel Cron calls it daily at 09:00 UTC to delete Announcements older than 6 months. Answers only requests with `Authorization: Bearer <CRON_SECRET>`; everything else gets a 401. |
| `/api/cron/send-notifications` | [app/api/cron/send-notifications/route.ts](../src/app/api/cron/send-notifications/route.ts), [vercel.json](../vercel.json) | Vercel Cron calls it daily at 02:00 and 14:00 UTC (two entries, since Vercel's free plan runs each only once a day) to delete Notifications over 30 days old and send ones that failed earlier. Same `CRON_SECRET` check. |
| `/unsubscribe` | [app/unsubscribe/page.tsx](../src/app/unsubscribe/page.tsx), [actions.ts](../src/app/unsubscribe/actions.ts) | Where the unsubscribe link in every email leads (`?token=`). Works signed out. Renders [UnsubscribeCard.tsx](../src/components/account/UnsubscribeCard.tsx), which asks for one press, because email apps open links by themselves. |
| `/api/unsubscribe` | [app/api/unsubscribe/route.ts](../src/app/api/unsubscribe/route.ts) | The `List-Unsubscribe` address: email apps POST to it when someone presses the app's own Unsubscribe button. Apps that open it in a browser instead are sent to `/unsubscribe`. |
| `/contact` | [app/contact/page.tsx](../src/app/contact/page.tsx) | Renders [components/contact/ContactPage.tsx](../src/components/contact/ContactPage.tsx): form posted to Formspree. The endpoint is still a placeholder. |
| anything else | [app/not-found.tsx](../src/app/not-found.tsx) | 404 page with a link home. |

**Pattern:** files in `src/app/` stay thin. Each `page.tsx` is a server component that exports `metadata` (page title and description) and renders a component from `src/components/<page>/`, which holds the UI.

## Server vs. client components

- Files starting with `'use client'` run in the browser too. Anything with state, effects, event handlers, or `component={Link}` needs it.
- Files without it are server components (the `page.tsx` files, `layout.tsx`, and simple Sections like Merch, Socials).
- [ThemeRegistry.tsx](../src/components/layout/ThemeRegistry.tsx) provides the MUI theme and CSS baseline to the whole app.

## Navigation

- Internal links use Next.js `Link` (`component={Link}` on MUI components).
- Nav links live in [src/data/navLinks.ts](../src/data/navLinks.ts) as `{ label, href }`. Links to a Home page Section use a hash, e.g. `/#socials`. Smooth scrolling comes from `scroll-behavior: smooth` in [globals.css](../src/app/globals.css).

## Folders

```
public/         Static files served from the site root (logos/, team.png)
src/
  app/          Next.js routes only: layout, page.tsx files, 404, global CSS
  components/
    layout/     Site-wide: Header, Footer, ThemeRegistry
    account/    Sign in, sign up, and profile page components
    admin/      Admin page components (GroupApprovalButtons is also used on the Group page)
    common/     Shared components (ConfirmDialog, ImagePickButton)
    home/       Home page Sections: Hero, IAmNow, Merch, Community, Socials
    groups/     Groups page and Group page components
    contact/    Contact page components
    icons/      Custom icons not in MUI
  data/         Static content and constants: groups.ts (Group constants), announcements.ts (Announcement page size and lifetime), sports.ts (Sport list), places.ts (countries, US states, Canadian provinces), images.ts (image limits), navLinks.ts
  db/           Database: schema.ts (Drizzle tables) and index.ts (the `db` client)
  lib/          Non-UI logic shared by pages (viewer.ts: who is looking; siteAdmin.ts: who is a Site Admin, safe in the browser; users.ts: users table; groups.ts: groups table; memberships.ts: memberships table and Members lists; joinRequests.ts: Requests to join and invite links; announcements.ts: announcements table; announcementForm.ts: Announcement form checks; events.ts: events table; eventForm.ts: Event form checks; groupNotifications.ts: what each Notification says; notifications.ts: the Notification queue; notificationSources.ts: the source of a Request to join Notification; notificationEmail.ts: the email's layout; email.ts: Resend; siteUrl.ts: full addresses for emails; groupManager.ts: who may manage a Group's posts, for server actions; membersOnly.ts: the members-only gate; calendar.ts: Calendar month grids and date and time text; groupForm.ts: Add / Edit Group form checks; groupImage.ts: the image in that form; groupPhotos.ts: group_photos table; imageStore.ts: storing and deleting images in Vercel Blob; shrinkImage.ts: shrinks picked images in the browser; ids.ts: checks for ids from the browser; easternTime.ts: today and the time in US Eastern time, for server-rendered pages; displayName.ts; clerkErrors.ts: messages for failed Clerk account changes)
  types/        Shared TypeScript types (e.g. `Group`, `User`; globals.d.ts types Clerk's session token claims)
  theme.ts      Brand colors (`colors`) and MUI theme
  proxy.ts      Clerk on every request; protects User-only routes (Next.js 16's name for middleware)
drizzle/        Generated SQL migrations (committed)
```

New components go in the folder for the page that uses them. Components shared by several pages go in a folder named for what they are (e.g. `components/common/`) once there is more than one. Styles repeated across Group components (hero and panel buttons, panels, hairlines) live in [components/groups/styles.ts](../src/components/groups/styles.ts). Build Group URLs with `groupPath(id)`, `editGroupPath(id)`, `invitePath(id, token)`, and `ADD_GROUP_PATH` from [data/groups.ts](../src/data/groups.ts), never by hand.

Don't create `src/pages/`: Next.js would treat it as the old Pages Router.

## Group data

Groups live in the **`groups`** table (see **Database**). Server code reads them through [src/lib/groups.ts](../src/lib/groups.ts) (`listGroups()`, `getGroup(id)`), which turns each row into the `Group` type from [src/types/group.ts](../src/types/group.ts): empty columns become missing fields, and links past `MAX_GROUP_LINKS` (3) are dropped. Client components never query the database; pages pass Groups to them as props. Owner ids never reach the browser: the Groups page works out ownership on the server. [src/data/groups.ts](../src/data/groups.ts) holds the constants both sides use (`DEFAULT_GROUP_IMAGE`, `MAX_GROUP_LINKS`).

| Column | Notes |
| --- | --- |
| `id` | Unique, URL-safe slug, e.g. `old-goat-track-club`. Also the Group page path. |
| `name`, `description` | Required. |
| `sport` | Required. Drives the sport pills. |
| `country` | ISO 3166-1 alpha-2 code (`US`), picked from the list in [places.ts](../src/data/places.ts). |
| `state` | Postal abbreviation (`MA`) picked from a list in the US and Canada; optional free text elsewhere. Drives the state filter. |
| `city` | Typed, with suggestions from cities other Groups use (`listKnownCities()`). All-lowercase or all-caps input is capitalized, except all-caps names of up to 3 letters ("NYC"). |
| `tags` | Text array, searchable on the Groups page. |
| `links` | JSON array of up to 3 `{ label, url }`, shown on the Group page. The icon is picked from the URL's site. |
| `image` | Optional: the URL of the Group image in Vercel Blob (see **Group images**). Without one the Group card uses `/logos/OGTC_OGoatG_KC.svg` and the Group page's hero is plain navy, full width. |
| `banner` | Unused. There is no separate Group banner. |
| `visibility` | `public` (default) or `private`. See **Private Groups**. |
| `invite_token` | A private Group's invite link secret (unique); null for public Groups. Never leaves the server except to the Owner and Site Admins. |
| `status` | `pending` (the default for new Groups), `approved`, or `rejected`. A CHECK constraint (migration `0010`) rejects any other value. See **Group Approval**. |
| `owner_id` | Required: the Group Owner's Clerk user id. Not a foreign key to `users`, so a Group doesn't depend on its Owner's row existing (it can be missing locally, where the webhook can't reach). |
| `created_at`, `updated_at` | The Groups page lists Groups oldest first. |

**Adding and editing.** The form posts to the server actions in [app/groups/actions.ts](../src/app/groups/actions.ts), which read the signed-in User from Clerk and check every field with `parseGroupForm()` in [groupForm.ts](../src/lib/groupForm.ts). That covers required fields (name, sport, description, country, city, and state in the US and Canada), length limits (`GROUP_LIMITS`), a sport from the Sport list, a country and state from the lists in [places.ts](../src/data/places.ts), at most 3 links, http(s)-only link URLs ("instagram.com/x" gets `https://` added), and `public` or `private` when the form offers the choice. Then they call `createGroup()` or `updateGroup()` in [lib/groups.ts](../src/lib/groups.ts). A new Group's id is a slug of its name, with `-2`, `-3`, ... added if taken (`new` is reserved). `updateGroup()` only writes when the User owns the Group or is a Site Admin (it takes a `GroupEditor`; see **Site Admin**).

**Deleting.** The Edit Group page ends with a **Delete this Group** card ([DeleteGroupSection.tsx](../src/components/groups/DeleteGroupSection.tsx)), which `GroupForm` renders when the page passes `canDelete`. The form holds both the save and delete transitions, so Save is disabled while a delete runs and Delete while a save runs. It asks first ([ConfirmDialog.tsx](../src/components/common/ConfirmDialog.tsx)), then calls the `deleteOwnedGroup` server action, which opens the Groups page. `deleteGroup()` also takes a `GroupEditor` and only deletes when the User owns the Group or is a Site Admin, in the same SQL statement. Its Memberships and Requests to join go with it (`on delete cascade`), and so do its Group gallery and image files.

**Group images.** Each Group has one optional image, picked in the form's **Group image** section ([GroupImageField.tsx](../src/components/groups/GroupImageField.tsx)).

- **In the browser:** picking a file (JPG, PNG, or WebP, up to 10 MB) shrinks it to a JPEG with `shrinkImage()` (longest side 1600px), which also drops hidden data such as where a photo was taken. Nothing is uploaded until the form is saved. Limits are in [data/images.ts](../src/data/images.ts).
- **On the server:** the file travels in the form itself, so `next.config.ts` raises the server action size limit to 2 MB (Vercel's own limit is 4.5 MB). `parseGroupImage()` checks it is a real JPEG of at most 1.5 MB, and the action checks the User may edit the Group before anything is uploaded. If saving fails, the new file is deleted again.
- **Deleting:** replacing or removing the image, or deleting the Group, deletes the old file. A failed delete is logged and otherwise ignored.
- **Environments share one Blob store.** Each keeps its files in its own folder (`production/`, `preview/`, `development/`), and `deleteImage()` skips files from any other. Preview databases are copies of Production's, so without this a preview could delete a live Group's image.

**Group gallery.** Up to 6 photos (`MAX_GROUP_PHOTOS`), for everyone who can see the Group page. [GroupGallery.tsx](../src/components/groups/GroupGallery.tsx) sits under the Group links in the About row: a **Photos** button showing the first three photos, small and overlapping. For most viewers it says how many photos there are and opens them large and uncropped in [PhotoViewer.tsx](../src/components/groups/PhotoViewer.tsx). For the Owner and Site Admins it says **Manage photos** and opens [ManagePhotosDialog.tsx](../src/components/groups/ManagePhotosDialog.tsx): every photo (each opening in the viewer) with controls to reorder and remove it, and **Add photos**. The Group image, when there is one, comes first everywhere the gallery shows (`withGroupImage()` in [groupImagePhoto.ts](../src/components/groups/groupImagePhoto.ts)). It isn't a `group_photos` row, so it doesn't count toward the 6, and Manage photos shows it without controls, pointing to Edit Group instead: a copy in the gallery would share its file, and removing it there would delete the hero's image. With no photos and no Group image, only the Owner sees the gallery, as **Add photos**. Each Add photos button has a tooltip saying what the photos are for and which files it takes (`ADD_PHOTOS_HINT`).

- **Data:** the **`group_photos`** table has `id`, `group_id`, `url`, `position` (lowest first), and `created_at`. Rows go away with their Group; `deleteGroup()` deletes their files too.
- **Who:** the Owner adds and reorders (`canArrangePhotos`); the Owner and Site Admins remove (`canRemovePhotos`). The server actions in [photoActions.ts](../src/app/groups/photoActions.ts) check again.
- **Adding:** photos are shrunk, checked, and stored like Group images, but upload as soon as they're picked, one at a time. `addGroupPhoto()` locks the Group's row while it counts, so two uploads at once can't go over the limit. If the row isn't added, the file is deleted again.

**Redirecting server actions.** `addGroup`, `editGroup`, and `deleteOwnedGroup` end in `redirect()`, which makes the client-side `await action()` reject with Next's redirect error. A `catch` around such a call must call `unstable_rethrow(error)` from `next/navigation` first, or it shows a failure message for a save that worked.

**Sport list:** [src/data/sports.ts](../src/data/sports.ts), alphabetical with **Other** last. Add sports there as they come up. The form links "Don't see your sport?" to the Contact page in a new tab.

Every Group has an Owner. The three placeholder Groups seeded for testing (owned by a made-up `"site-admin"` id) were deleted by migration `0006` once real Site Admins existed.

## Group Approval

New Groups start **pending**, and only a Site Admin's approval lists them. Groups that existed before this (migration `0009`) were set to approved.

- **Hidden until approved:** `listGroups()` and `listKnownCities()` in [lib/groups.ts](../src/lib/groups.ts) only read approved Groups, so pending and rejected ones never reach the Groups page or the City suggestions. The Group page shows them only to their Owner and Site Admins (`canSeeGroup` in [viewer.ts](../src/lib/viewer.ts)); everyone else gets "Group not found".
- **Can't be joined:** `addMembership`, `addJoinRequest`, and `acceptInvite` only act on approved Groups, in the same SQL statement, so calling the server actions directly can't get around it. `joinGroup` reports an error. The hero doesn't offer Join to a Site Admin looking at an unapproved Group, and a private Group's invite link and Requests card stay hidden until it's approved.
- **Reviewing:** the Admin page lists pending Groups first, with **Approve** and **Reject** ([GroupApprovalButtons.tsx](../src/components/admin/GroupApprovalButtons.tsx); Reject asks first). The same buttons show on the Group page's notice for Site Admins. They call `approveGroupAsAdmin` / `rejectGroupAsAdmin` in [app/admin/actions.ts](../src/app/admin/actions.ts), which check `isSiteAdmin()`, then `approveGroup()` (pending or rejected → approved) or `rejectGroup()` (pending → rejected). Both report an error if another Site Admin got there first.
- **Rejected Groups are kept**, not deleted, so the Owner can see what happened. A Site Admin can approve one later from its Group page, or delete it from the Admin page.
- **Telling the Owner:** [ApprovalNotice.tsx](../src/components/groups/ApprovalNotice.tsx) under the Group page's hero ("Waiting for approval" or "Not approved"), a chip in **My Groups**, and an email (see **Notifications**).
- **Editing** an approved Group doesn't send it back for review.

## Joining

A User joins a public Group with **Join** on its Group card or Group page, and becomes a Member; **Leave** undoes it. Anyone can join a public Group instantly. Private Groups take a request or an invite instead (see **Private Groups**). Joining also turns on that Group's Notifications (there is no separate subscribe step).

- **Button:** [JoinButton.tsx](../src/components/groups/JoinButton.tsx), shared by the card and the hero. Visitors get a link to `/sign-in?redirect_url=<this page>`. For Users it calls the `joinGroup` / `leaveGroup` server actions in [app/groups/actions.ts](../src/app/groups/actions.ts) and flips right away with `useOptimistic` (the `useMembershipToggle` hook in [useMembership.ts](../src/components/groups/useMembership.ts)). On a Group page, `GroupMembershipProvider` ([GroupMembership.tsx](../src/components/groups/GroupMembership.tsx)) gives the hero and the join prompt one shared state, so they never disagree while a save runs. The actions revalidate `/groups` and every Group page, so the page re-renders with the saved state; if the action fails, the button flips back and a message appears. Leave doesn't ask for confirmation on public Groups, because rejoining is one click (private Groups ask; see **Private Groups**).
- **Server:** the actions read the User from Clerk, call `ensureUser()` ([users.ts](../src/lib/users.ts)) so the User's row exists even if the webhook never arrived (local development), then `addMembership()` / `removeMembership()` in [memberships.ts](../src/lib/memberships.ts). Both are safe to repeat: joining twice, leaving a Group you're not in, or joining a Group you own or that doesn't exist does nothing. `joinGroup` refuses private Groups, and `addMembership` only ever inserts into a public Group, so calling the action directly can't get around it.
- **Owners** are Members by owning the Group (`owner_id`), with no Membership row. They get Edit Group instead of Join and have no Leave.
- **My Groups** on the Profile (`/profile/groups`) lists the Groups a User owns or joined.

## Private Groups

The Owner picks **Public** or **Private** under "Who can join" in the Add / Edit Group form (shown only to the Owner: `canSetVisibility` in [viewer.ts](../src/lib/viewer.ts)). Private Groups are still listed with their public info. Users get in only through a **Request to join** the Owner approves, or the **invite link**. All of it lives in [lib/joinRequests.ts](../src/lib/joinRequests.ts), called from the server actions in [app/groups/actions.ts](../src/app/groups/actions.ts).

- **Requests:** `requestToJoin` / `cancelJoinRequest` add or delete a row in `join_requests` (only for a private Group the User isn't in). [JoinRequestButton.tsx](../src/components/groups/JoinRequestButton.tsx) (hero and lock; the Group card only links to the page) flips between **Request to join** and **Requested** right away with `useOptimistic` ([useJoinRequest.ts](../src/components/groups/useJoinRequest.ts)) and shows a small "Request sent" / "Request canceled" message. On a Group page, `GroupJoinRequestProvider` gives the hero and the lock one shared state.
- **Approving:** the Owner and Site Admins (`canManageRequests`) get a card ([JoinRequestsCard.tsx](../src/components/groups/JoinRequestsCard.tsx)) in the right column under Members: the invite link first, then **Requests to join**, each requester's display name and photo with a check (Approve) and an X (Decline), each with a tooltip. `getMembersOnlyContent` loads it (as `requests`) only for them. `approveRequest` deletes the request and inserts the Membership in one statement; `declineRequest` just deletes it, so the User can ask again. Both check `canManageRequests` on the server and report an error if the request is already gone.
- **Invite link:** `/groups/<id>?invite=<token>` (`invitePath`), where the token is `groups.invite_token`: 18 random bytes, made when the Group goes private. The card shows the full link with **Copy** and **Reset link** (`resetInviteLink`, which asks first). When the page is opened with the current token, non-members get **Accept invite** ([AcceptInviteButton.tsx](../src/components/groups/AcceptInviteButton.tsx); Visitors sign in and come back to the same link). `acceptGroupInvite` checks the token again in the same statement that adds the Membership, clears any pending request, then drops the token from the address. A stale token shows "This invite link no longer works".
- **What non-members see:** the hero and About row as usual, then [PrivateGroupLock.tsx](../src/components/groups/PrivateGroupLock.tsx) in place of the members-only area: a big lock, "This is a private Group", and the request (or invite) button. No locked placeholders. Site Admins still see the members-only content.
- **Leaving** a private Group asks first ([JoinButton.tsx](../src/components/groups/JoinButton.tsx) with `isPrivate`), since getting back in takes a new invite or request.
- **Switching to public** (`updateGroup`) clears the invite token and deletes pending requests; those Users can then join directly. Switching back to private makes a new token.
- **Telling the Owner:** a new request emails them (see **Notifications**).
- **Not yet:** no pending-request counts outside the Group page.

## Accounts

- **Clerk owns sign-in.** Users sign in with an email code, a password, or Google (switched on in the Clerk dashboard, not in code). Names are Clerk's optional first and last name. [layout.tsx](../src/app/layout.tsx) wraps the app in `<ClerkProvider>`, which points at our `/sign-in` and `/sign-up` pages and styles Clerk's forms with the theme's navy, font, and corner radius.
- **[proxy.ts](../src/proxy.ts)** runs Clerk on every request. Every page is public except those in `isUserOnlyRoute` (currently `/profile` and its sections, `/groups/new`, and `/groups/<id>/edit`), which send Visitors to sign in, and `isSiteAdminRoute` (`/admin`), which also sends Visitors to sign in and gives signed-in Users who aren't Site Admins a 404 (see **Site Admin**). The proxy is given `signInUrl` and `signUpUrl` so that redirect goes to our `/sign-in` page; without them Clerk redirects to its hosted page on another domain, which errors during client-side navigation. Buttons that lead to a User-only page (e.g. "Add your Group") link Visitors straight to `/sign-in?redirect_url=...` instead, built with `signInPath()` in [navLinks.ts](../src/data/navLinks.ts).
- **Header:** Visitors get **Sign in** (and **Sign up** in the mobile menu); signed-in Users get our own avatar menu ([AccountMenu.tsx](../src/components/layout/AccountMenu.tsx)): their photo or initials, name and email, then Profile, My Groups, Notifications, **Admin** for Site Admins, and Sign out. The mobile menu lists the same links. It uses Clerk's `useAuth()`, `useUser()`, and `useClerk().signOut()` because the Header is a client component.
- **Profile:** built from our own components, not Clerk's `<UserProfile>`. They change the account through Clerk's browser API on the `useUser()` resource (`update`, `setProfileImage`, `createEmailAddress`, `updatePassword`, `createExternalAccount`). Changes to email, password, and Google go through `useReverification()`, which shows Clerk's own confirm-it's-you dialog when the session needs it. Clerk errors are turned into messages by `clerkErrorMessage()` in [clerkErrors.ts](../src/lib/clerkErrors.ts). After a name or email change, the `syncMyAccount` server action updates the `users` row right away. Profile photos are stored by Clerk; the `users` table keeps each photo's URL (`image_url`) so the Members list can show it.
- **Deleting an account:** **Delete account** under Sign-in & security asks first, then calls the `deleteMyAccount` server action, which requires a recent confirm-it's-you step (`useReverification()` shows Clerk's dialog). While the User owns any Group, the card lists those to delete first, and the action refuses too. `createGroup()` refuses an Owner with no `users` row, in case a Group was being added meanwhile. It deletes the Clerk account, then calls `deleteUser()` in [users.ts](../src/lib/users.ts); the `user.deleted` webhook calls it as well, so it still happens if either one fails. `deleteUser()` deletes the `users` row (Memberships, Requests to join, and Notifications go with it) and emails to Owners about their Requests to join, and clears `author_id` on what they posted.
  - **Deleted from the Clerk dashboard** (by staff), an account can still own Groups. Those stay up, keeping the old `owner_id`, and the Admin page shows **No Owner** for them.
  - **Clerk setting:** turn off **Allow users to delete their accounts** in each Clerk instance. Our action doesn't need it, and while it's on, someone could call Clerk from the browser and skip the owned Groups check.
- **Display name:** first and last name, or `"Old Goat"` if neither is set. Never fall back to the email: the Members list must not show contact info. Lives in `getDisplayName()` in [displayName.ts](../src/lib/displayName.ts).
- **Phone numbers** are not collected yet (deferred past the January release), so Notifications are email-only.

## Database

Neon Postgres, accessed with Drizzle. The schema is [src/db/schema.ts](../src/db/schema.ts); server code calls `getDb()` from [src/db/index.ts](../src/db/index.ts), which connects on first use, so pages that never query the database (and `yarn build`) work without `DATABASE_URL`. Only server code may touch the database ([users.ts](../src/lib/users.ts), [groups.ts](../src/lib/groups.ts), [memberships.ts](../src/lib/memberships.ts), [announcements.ts](../src/lib/announcements.ts), [events.ts](../src/lib/events.ts), and [notifications.ts](../src/lib/notifications.ts) import `server-only` to enforce this).

**`users`** mirrors each Clerk account: `id` (the Clerk user id), `display_name`, `email` (primary email; null if the account has none), `image_url` (profile photo; null if the User hasn't added one), `email_notifications` (default on), `unsubscribe_token` (the secret in the User's unsubscribe links), `created_at`, `updated_at`. It is kept in sync two ways:

1. **Clerk webhook** (`/api/webhooks/clerk`): on `user.created` / `user.updated` it upserts the row from the event's own user data (no call back to Clerk, so late or retried events still succeed); on `user.deleted` it calls `deleteUser()` (see **Deleting an account**).
2. **Profile page:** opening any `/profile` page upserts the row too (and saving a name, email, or photo does it again), writing only if the name, email, or photo changed. This covers local development, where Clerk can't reach the webhook, and any missed webhook. Joining or adding a Group, and an Owner opening their Group page, also create the row if it's missing (`ensureUser()`), so Owners always appear in their Members list.

**`join_requests`** holds pending Requests to join private Groups: `user_id` (foreign key to `users`), `group_id` (foreign key to `groups`), `requested_at`. The primary key is `(user_id, group_id)`, so a User has at most one pending request per Group, and `join_requests_group_id_idx` covers a Group's requests. Rows are deleted on approve or decline, and with their User or Group (`on delete cascade`).

**`memberships`** records who joined which Group: `user_id` (foreign key to `users`), `group_id` (foreign key to `groups`), `joined_at`, `muted` (no Notifications from this Group; default off). The primary key is `(user_id, group_id)`, so a User joins a Group at most once, and `memberships_group_id_idx` covers looking up a Group's Members. Rows are deleted with their User or Group (`on delete cascade`), so deleting an account through the webhook also removes its Memberships. Group Owners have no row (see **Joining**).

**`notifications`** holds one row per email: see **Notifications**.

**Webhook URL:** Clerk's endpoint must use the production domain, `https://old-goat-athletics.vercel.app/api/webhooks/clerk`. Vercel Deployment Protection (Standard Protection) puts every other URL, including the team URL `old-goat-athletics-old-goat1.vercel.app` and all preview URLs, behind a Vercel login, so Clerk gets a 401 there. Webhooks therefore only reach production; previews rely on the Profile page sync. Subscribed events: `user.created`, `user.updated`, `user.deleted`. When a custom domain and Clerk's production instance are set up, create a new endpoint on that domain and update `CLERK_WEBHOOK_SIGNING_SECRET` in Vercel.

### Environment variables

Set in Vercel by the Clerk and Neon integrations (Preview and Production). They are secret, so `vercel env pull` can't download them; copy them into `.env.local` by hand for local work.

| Variable | From |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk dashboard → API keys (Development instance until there's a domain) |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Clerk dashboard → Webhooks → the endpoint's signing secret. Add to Vercel by hand. |
| `DATABASE_URL` | Neon. Locally, use the connection string of the Neon **`dev` branch**, never production. |
| `BLOB_READ_WRITE_TOKEN` | Vercel → Storage → the Blob store, connected with a read-write token. Without it, saving a Group with a new image fails. |
| `CRON_SECRET` | Any long random string (at least 16 characters). Add to Vercel by hand (Production); Vercel Cron sends it to the `/api/cron/` routes. Without it they refuse to run. |
| `RESEND_API_KEY` | Resend dashboard → API Keys ("Sending access" is enough). Without it no Notifications are queued or sent. |
| `EMAIL_FROM` | Who emails come from, e.g. `Old Goat Athletics <hello@yourdomain.com>`. The domain must be verified in Resend. Not needed when `NOTIFICATIONS_TEST_EMAIL` is set. |
| `NOTIFICATIONS_TEST_EMAIL` | Sends every email to this one address instead of to Users. Required locally and on previews; leave it out of Production once launched. Without a domain it must be the Resend account's own email. |

### Changing the schema

1. Edit [schema.ts](../src/db/schema.ts).
2. `yarn db:generate --name <what_changed>` writes a SQL migration to `drizzle/`. Commit it.
3. `yarn db:migrate` applies it to the database in `.env.local` (the `dev` branch).
4. On Vercel, the `vercel-build` script runs `drizzle-kit migrate` before `next build`, so each deployment migrates the database it's connected to. Local `yarn build` doesn't migrate.

### Neon branches

Each environment has its own database, so data and schema changes in one never reach another:

| Neon branch | Used by | Notes |
| --- | --- | --- |
| `main` | Production | Migrated when `main` deploys, i.e. after a PR merges. |
| `preview/<git-branch>` | That git branch's Preview deployments | Created by the Neon integration on the first Preview deployment, as a copy of `main` at that moment (real Groups and Users included). Migrated by each Preview deployment, so a PR's migrations never touch production. Deleted when the Vercel deployment is deleted, or with **Clean up branches** in Neon. |
| `dev` | Local development (`.env.local`) | Migrated by hand with `yarn db:migrate`. Resetting it from `main` throws away local test data. |

## Who is viewing

[src/lib/viewer.ts](../src/lib/viewer.ts) decides how the person looking at a Group page relates to it. `getCurrentUserId()` returns the signed-in User's id from the session token (no network call; `null` for a Visitor), and `getGroupRole(group, userId, hasJoined)` turns that into a `GroupRole`: `visitor`, `user`, `member` (has a Membership), or `owner` (owns the Group, which also makes them a Member). The Group page's server component looks up the Membership with `hasJoined()` (skipped for Visitors and the Owner), works out the role, and passes it down, so members-only content and Owner controls can be added by checking the role without restructuring the page. Members-only data must still be checked on the server, never only hidden in the UI.

Being a Site Admin is separate from the `GroupRole` (see **Site Admin**). Permission checks take both: `canSeeMembersOnly(role, siteAdmin)` and `canEditGroup(role, siteAdmin)`. Pages and server actions use these rather than comparing roles by hand, so the rules live in one place.

## Members-only content

The bottom of the Group page (design **C1**) is for Members and the Owner only. Above it, [GroupHero.tsx](../src/components/groups/GroupHero.tsx) puts the Group's name and actions on navy, with the Group image large on the right when there is one, and the About row shows the description, tag chips, and [GroupLinks.tsx](../src/components/groups/GroupLinks.tsx) as a short list.

- **The gate:** `getMembersOnlyContent(group, role, userId, siteAdmin)` in [membersOnly.ts](../src/lib/membersOnly.ts) is the one place members-only data is loaded. It returns `null` unless `canSeeMembersOnly(role, siteAdmin)` ([viewer.ts](../src/lib/viewer.ts)) says the viewer is a Member, the Owner, or a Site Admin, so for anyone else nothing is queried and nothing reaches the page. The result is a `MembersOnlyContent` ([types/group.ts](../src/types/group.ts)): the Members list, Announcements, and Events (upcoming and recent past ones).
- **Members list:** `listGroupMembers()` in [memberships.ts](../src/lib/memberships.ts): the Owner first (if they have a `users` row), then Members in the order they joined. Each entry is a `GroupMember` with the display name, initials (`getInitials()` in [displayName.ts](../src/lib/displayName.ts)), and whether it's the Owner or the viewer. No emails, and no user ids except for Site Admins, who get each non-Owner's `userId` so they can remove them.
- **Layout:** [MembersOnlySection.tsx](../src/components/groups/MembersOnlySection.tsx). Left column: [TwoWeekStrip.tsx](../src/components/groups/TwoWeekStrip.tsx) (the next two weeks, with **Open <Month>**, which shows [GroupCalendar.tsx](../src/components/groups/GroupCalendar.tsx) in a dialog) above [NextUpCard.tsx](../src/components/groups/NextUpCard.tsx) (a ticket of one steady minimum height: date stub, title, time and place, and **View details**, which opens the description in a dialog), then [GroupAnnouncements.tsx](../src/components/groups/GroupAnnouncements.tsx); right column: [MembersCard.tsx](../src/components/groups/MembersCard.tsx) (the Member count by its heading, the first names in two columns and a **See all** dialog; the Owner's avatar has a star badge with an "Owner" tooltip, and "Owner" follows their name), and on private Groups the Requests to join card.
- **Non-members** (`content` is `null`) get [JoinPrompt.tsx](../src/components/groups/JoinPrompt.tsx) in place of the whole area (a `prompt` look of [JoinButton.tsx](../src/components/groups/JoinButton.tsx): **Join Group**, or **Sign in to join** for Visitors), and no placeholders of the rest. While the join saves, the prompt's button shows **Joining…**; joining revalidates the page, which then renders with the content.
- **Dates:** [calendar.ts](../src/lib/calendar.ts) builds month grids from `YYYY-MM-DD` keys and writes dates and times ("Thu, Dec 17", "6:30 to 8:00 PM") by hand (no `Intl`), so server and browser render the same text. The page passes today and the time of day in US Eastern time (`easternNow()` in [easternTime.ts](../src/lib/easternTime.ts); Vercel's servers run in UTC, already tomorrow by the US evening) to `GroupEventsProvider` for the first render; `useSyncExternalStore` then switches to the viewer's own today and time.

## Announcements

Posts from a Group to its Members, shown in **Announcements** on the Group page ([GroupAnnouncements.tsx](../src/components/groups/GroupAnnouncements.tsx)).

- **Stored** in the `announcements` table: `id` (UUID), `group_id` (foreign key to `groups`, `on delete cascade`), `author_id` (Clerk user id of whoever posted it; not a foreign key, and null once they delete their account), `title`, `body` (plain text, shown with its line breaks), `created_at`, `edited_at` (null until edited; edited ones say "edited"). `announcements_group_id_created_at_idx` covers a Group's newest first. Announcements are deleted 6 months after they're posted: the Group page stops showing them at once, and a daily Vercel Cron job (`/api/cron/delete-old-announcements`, scheduled in [vercel.json](../vercel.json)) deletes them with `deleteExpiredAnnouncements()`. Queries live in [announcements.ts](../src/lib/announcements.ts), which formats dates on the server in US Eastern time ("Dec 14", plus the year for older ones) and sets `isNew` on ones posted in the last 24 hours, which the Group page marks **New**.
- **Read** only through the members-only gate, so non-members never get them, and only Announcements from the last 6 months (`ANNOUNCEMENT_LIFETIME_MONTHS` in [data/announcements.ts](../src/data/announcements.ts)). The page loads the newest 5 (`ANNOUNCEMENTS_PAGE_SIZE`) and how many there are in all. They show in one white panel; when there are more, **Load older Announcements** under it loads the next 5. More pages come from the `fetchAnnouncements` server action, which goes through `loadAnnouncements()` in [membersOnly.ts](../src/lib/membersOnly.ts) and checks the viewer can see members-only content again. Pages are keyset-paged on (posted time, id), so a new post never shifts them. [useAnnouncementFeed.ts](../src/components/groups/useAnnouncementFeed.ts) holds what's loaded; after the Owner posts, edits, or deletes, it loads again as many as are shown, so older pages stay correct too.
- **Posted** by the Owner and Site Admins (`canManageAnnouncements` in [viewer.ts](../src/lib/viewer.ts)). They get **New Announcement** beside the heading, which slides the Title and Message form open above the list, and **Edit** (the card turns into the same form) and **Delete** (in red) (asks first with [ConfirmDialog.tsx](../src/components/common/ConfirmDialog.tsx)) on each one. Members only read.
- **Server actions** in [announcementActions.ts](../src/app/groups/announcementActions.ts): `postAnnouncement`, `editAnnouncement`, and `removeAnnouncement` each check again that the signed-in User owns the Group or is a Site Admin (`getGroupManagerId()` in [groupManager.ts](../src/lib/groupManager.ts), shared with Events), check the form with `parseAnnouncementForm()` ([announcementForm.ts](../src/lib/announcementForm.ts): title up to 120 characters, message up to 5,000), only touch Announcements of that Group, and revalidate the Group page.

## Events

Things a Group has on a date (workouts, races, socials), shown in **Next up** ([NextUpCard.tsx](../src/components/groups/NextUpCard.tsx)), on the **next two weeks** ([TwoWeekStrip.tsx](../src/components/groups/TwoWeekStrip.tsx)), and on the **Calendar** ([GroupCalendar.tsx](../src/components/groups/GroupCalendar.tsx)).

- **Stored** in the `events` table: `id` (UUID), `group_id` (foreign key to `groups`, `on delete cascade`), `author_id` (not a foreign key, like Announcements), `title`, `date` (`date`), `start_time` and `end_time` (`time`; `end_time` optional; earlier than the start means the Event runs past midnight, see `endsNextDay()`), `location` and `description` (either may be empty), `cancelled`, `created_at`, `updated_at`. Dates and times are the Group's local time as the Owner wrote them, with no time zone, so they read the same for everyone. `events_group_id_date_idx` covers a Group's Events in date order. Queries live in [events.ts](../src/lib/events.ts).
- **Read** only through the members-only gate. `listGroupEvents()` loads the Group's Events in date order, cancelled ones included: up to 200 from yesterday in US Eastern time on (`upcomingFrom()`), so every viewer's today is covered, and the 200 newest before that, for **Past Events**. When a limit cuts some off, it also says where the loaded Events stop (`eventsLoaded`), and the strip and the Calendar don't step past that (the Calendar says **Older Events aren’t shown**).
- **Shared on the page** by [GroupEvents.tsx](../src/components/groups/GroupEvents.tsx) (`GroupEventsProvider`, read with `useGroupEvents()` from [useGroupEvents.ts](../src/components/groups/useGroupEvents.ts)), which wraps the members-only area. It holds today, the Events, and which one Next up shows: the one the viewer picked, else the next one that isn't cancelled or already over (past its end time, or an hour after it started when it has none; `eventIsOver()` in calendar.ts). Past Events never go in Next up (a picked Event falls back to the next one once its day has passed), except one from last night that's still going, which can be picked and edited until it's over (`canPick`). Hovering or focusing a day with Events (or tapping it, except an upcoming day with one Event, where a tap just shows it in Next up) shows their title, when, where, and the start of their details in [EventsTooltip.tsx](../src/components/groups/EventsTooltip.tsx), on the strip and the Calendar alike. Past days with Events aren't buttons (they can't go in Next up) and don't change on hover; they take focus only so keyboards reach the tooltip. Events that finished earlier today can still be picked. Next up says **Next up**, **Coming up** (a later one was picked), **Earlier today**, or **Cancelled**.
- **Next two weeks:** 14 days from the viewer's today (`daysFrom()` in calendar.ts), 7 to a row below `md`. Arrows step it 14 days back or forward: on either end from `md` up, and under the days below that, so on phones the days get the full width and stay 44px wide to tap. **Today** in its header returns; away from today the heading names the days shown ("Dec 14 to 27", `formatDayRange()`), and **Open <Month>** opens the month the strip starts in. Today is navy and past days have softer numbers. Days with Events are buttons with a solid gold outline (gray when every Event that day is cancelled) that show that day's Event in Next up; today keeps its navy and gains the outline when it has an Event, and the day whose Event is in Next up is tinted gray. These colors come from `dayLook()` in [styles.ts](../src/components/groups/styles.ts), shared with the Calendar.
- **Calendar:** in a dialog opened from **Open <Month>** beside the strip (it fills the screen on phones, so its days stay 44px wide); picking anything in it closes the dialog and moves the strip to the two weeks holding that day. Days use the same `dayLook()` colors as the strip, and days with Events are buttons that show that day's Event in Next up (past ones show the tooltip instead). Under the grid, the shown month's Events, scrolling past about six (the list takes focus, so keyboards can scroll it); each upcoming one is a button that does the same, and past ones are plain rows; cancelled ones are struck through with a **Cancelled** chip.
- **Managed** by the Owner and Site Admins (`canManageEvents` in [viewer.ts](../src/lib/viewer.ts)): **Add an Event** beside the next two weeks and in the Calendar dialog and **Edit Event** on Next up open [EventDialog.tsx](../src/components/groups/EventDialog.tsx) (design D): Title, Date, Starts, Ends (optional), Location (optional), Details (optional). Date and the times are MUI X pickers ([EventWhenFields.tsx](../src/components/groups/EventWhenFields.tsx)); on submit, [eventWhen.ts](../src/components/groups/eventWhen.ts) adds their values to the form as `YYYY-MM-DD` and `HH:MM`, so the server checks them like any other field. Editing also offers **Cancel this Event** (it stays listed, marked cancelled; **Restore Event** undoes it) and **Delete** (removes it for good), each after asking with [ConfirmDialog.tsx](../src/components/common/ConfirmDialog.tsx). The dialog fills the screen on phones. No repeating Events, RSVPs, or reminders yet.
- **Server actions** in [eventActions.ts](../src/app/groups/eventActions.ts): `postEvent`, `editEvent`, `setEventCancelled`, and `removeEvent` each check the User with `getGroupManagerId()`, check the form with `parseEventForm()` ([eventForm.ts](../src/lib/eventForm.ts): a real date, `HH:MM` times with the end different from the start and at most 12 hours after it when it runs past midnight, a title up to 120 characters, an optional location up to 120, details up to 2,000), only touch Events of that Group, and revalidate the Group page. Posting or editing refuses a date before yesterday in US Eastern time (`upcomingFrom()`), since Events are posted ahead of time; the dialog already refuses dates before the viewer's today (or before the Event's own date, when it's from last night and still going). Past Events can't be opened in the form, since Edit Event is on Next up.

## Notifications

Emails about a User's Groups, sent through Resend. No texts yet.

- **Sent for** (wording and recipients in [groupNotifications.ts](../src/lib/groupNotifications.ts)):
  - To the Owner and every Member, including whoever posted it, so they know it went out (Site Admins only if they own or joined the Group): a new Announcement; a new Event; a new date, time, or location for an Event; an Event cancelled or restored. Deleting an Event that wasn't cancelled counts as cancelling it. Other edits send nothing, and neither does anything about an Event that's over.
  - To the Owner only: their Group was approved or rejected, or someone asked to join their private Group (at most once a day per person).
- **Who gets them:** Users with an email and **Email me** on (`users.email_notifications`), minus Members who muted the Group (`memberships.muted`; leaving and joining again unmutes it). Checked when queued and again when sent. One that's out of date by then is skipped too: the Announcement was deleted, the Event is over, or there's a newer Notification about the same thing.
- **Queue:** server actions save the change first, then call `notify()` in [notifications.ts](../src/lib/notifications.ts), which adds one `notifications` row per User (`user_id`, `group_id`, `source`, `message`, `batch_key`, `status`: `queued`, `sent`, `failed`, or `skipped`, `claimed_at`, `sent_at`, `created_at`). `after()` sends the queue once the page has responded. A problem with Notifications never fails the action itself.
- **Sending:** `sendQueuedNotifications()` claims one batch at a time (up to 100 emails, one Resend request). [email.ts](../src/lib/email.ts) retries passing problems. Whatever is still queued goes out with the next Notification or the twice-daily job, and is given up on after 24 hours. `batch_key`, with the environment in front (previews copy Production's queue), is Resend's idempotency key, which it remembers for 24 hours, so a retry never delivers twice. If Resend refuses a batch as invalid, it's split in half and each half sent again, until the bad email is on its own.
- **The email** ([notificationEmail.ts](../src/lib/notificationEmail.ts)): HTML and plain text, with a link to the Group page, to the Notifications settings, and to unsubscribe. Everything Users wrote is escaped. Links use the live site's domain ([siteUrl.ts](../src/lib/siteUrl.ts)), which follows the custom domain once Vercel has one.
- **Only Production emails Users.** Previews copy the real accounts, so there and locally nothing is sent unless `NOTIFICATIONS_TEST_EMAIL` is set, and then everything goes to that address with "[Test, for <name>]" in the subject.
- **Going live** needs a domain: verify it in Resend (DNS records), then set `RESEND_API_KEY` and `EMAIL_FROM` in Vercel's Production environment. Until then Production queues and sends nothing.
- **Limits:** Resend's free plan sends 100 emails a day and 3,000 a month, counting each recipient, so a Group with over 100 Members needs a paid plan.

## Site Admin

Site Admins are Old Goat Athletics staff who moderate Groups. Being one is not a `GroupRole`: a Site Admin isn't a Member of a Group unless they join it, but gets extra powers on every Group.

- **Making someone a Site Admin:** in the Clerk dashboard, open the User and set their **public metadata** to `{ "role": "admin" }`. Do it in each Clerk instance (Development for local and previews, Production for the live site). Users can't change their own public metadata. Removing the key takes the role away. The change reaches the session token when it next refreshes (about a minute), or right away after signing out and in.
- **Session token:** Clerk dashboard → Sessions → Customize session token must include `{ "metadata": "{{user.public_metadata}}" }`. That puts the role in the token, so `isSiteAdmin()` in [viewer.ts](../src/lib/viewer.ts) reads it with no network call, and it works the same on every Neon branch. [types/globals.d.ts](../src/types/globals.d.ts) types the claim. The one rule for who is a Site Admin is `hasSiteAdminRole()` in [siteAdmin.ts](../src/lib/siteAdmin.ts), which `isSiteAdmin()`, the proxy, and the Header all use, so they always agree. Without the custom session token, nobody is a Site Admin (it fails closed).
- **What they can do:**
  - **Approve or reject new Groups** (see **Group Approval**).
  - **Edit any Group.** **Edit Group** shows on the Group page hero (next to Join or Leave) and as an icon on every Group card. `updateGroup()` in [groups.ts](../src/lib/groups.ts) takes a `GroupEditor` and skips the ownership check for Site Admins.
  - **Delete any Group** from the Admin page, or from its Edit Group page like the Owner (see **Deleting**). `deleteGroup()` removes the row, and its Memberships and Requests to join go with it (`on delete cascade`).
  - **See members-only content** on every Group without joining (`canSeeMembersOnly`).
  - **Manage private Groups.** Approve or decline Requests to join and reset the invite link on any private Group (but not switch it between public and private).
  - **Remove Members.** The Members dialog shows **Remove** next to everyone but the Owner. It asks first ([ConfirmDialog.tsx](../src/components/common/ConfirmDialog.tsx)), then calls the `removeMember` server action. Removing works like Leave, and the Member can join again.
  - **Post Announcements and Events** on any Group, and edit, cancel, or delete them, like the Owner (see **Announcements** and **Events**).
- **What they can't see:** Users' emails. The site never shows contact info; the Clerk dashboard has it.
- **Checked on the server, every time:** the proxy guards `/admin`, the Admin page checks `isSiteAdmin()` again, and every admin server action (`approveGroupAsAdmin`, `rejectGroupAsAdmin`, `deleteGroupAsAdmin`, `removeMember`, `editGroup`, `deleteOwnedGroup`, `approveRequest`, `declineRequest`, `resetInviteLink`, and the Announcement and Event actions) checks the role before doing anything. `editGroup` and `deleteOwnedGroup` check "Owner or Site Admin" inside their UPDATE / DELETE statement (`GroupEditor`). `removeMember` also refuses the Owner, and both `removeMember` and `deleteGroupAsAdmin` report an error when there was nothing to remove (e.g. another Site Admin got there first). The Header's **Admin** link (in the avatar menu and the mobile menu) reads the session token in the browser with `useAuth()`, but only decides whether to show the link.
- **Dates** on the Admin page are shown in US Eastern time, formatted on the server.

## Checks (required before work is done)

| Command | Must be |
| --- | --- |
| `yarn build` | succeeds |
| `yarn lint` | no errors or warnings |
| `yarn doctor` | **100 / 100** |

The site owner runs the dev server (`yarn dev`) themselves.
