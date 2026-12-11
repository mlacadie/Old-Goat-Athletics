# Glossary

The shared vocabulary for Old Goat Athletics. When we talk about the site (in issues, commits, code, or conversations with Claude), use these terms with these meanings. If a term here stops matching reality, update this file first.

This describes the site we are building toward, not only what exists today. Terms marked **(planned)** belong to features in [ROADMAP.md](ROADMAP.md) that are not built yet. Remove the marker when the feature ships. Feature names (**Next.js Migration**, **TypeScript**, **Accounts**, **Clerk Production**, **Group Pages**, **Add a Group**, **Site Admin**, **Group Approval**, **Group Gallery**, **Joining**, **Private Groups**, **Members-only Content**, **Announcements**, **Events & Calendar**, **Past Events**, **Notifications**, **Site Redesign**, **Group View Redesign**, **Shopify Store**) are defined in the roadmap.

## People

| Term | Meaning |
| --- | --- |
| **Visitor** | Anyone browsing the site who is not signed in. Can see public pages, the Groups directory, and each Group's public info. |
| **User** | Someone with an account who is signed in. Every User is also able to do everything a Visitor can. |
| **Member** | A User who has joined a specific Group. Membership is per Group: one User can be a Member of many Groups. The Group Owner is a Member of their own Group by owning it. Members see a **Member** badge on the Group card and Group page. Stored in the `memberships` table. |
| **Group Owner** | The User who owns a Group, usually the one who added it. Every Group has exactly one (the `ownerId` field). Sees a **Your Group** badge on their Group card and Group page, edits the Group's info and links with **Edit Group**, and **(planned)** manages its Announcements and Events. A Site Admin can also edit the Group, but never becomes its Owner. |
| **Site Admin** | Old Goat Athletics staff with the `admin` role in Clerk. Can edit or delete any Group, remove its Members, and see every Group's members-only content without joining, from the Group pages or the **Admin page**. Not a Member of a Group unless they join it. Never sees Users' emails on the site. |
| **Admin page** | `/admin`, for Site Admins only: every Group, newest first, with **View**, **Edit**, and **Delete**. Linked as **Admin** in a Site Admin's avatar menu. |

"Member" always means *Member of a Group*. Someone with an account is a **User**, not a member of the site.

## Groups

| Term | Meaning |
| --- | --- |
| **Group** | A club, team, or crew listed on the site (e.g. "Old Goat Track Club"). This is the canonical term. Stored in the `groups` database table. Older copy may say "club"; it means the same thing. |
| **Groups page** | The directory at `/groups` that lists every Group as a card, with search, sport pills, and a state filter. |
| **Sport pills** | The row of sport filter buttons on the Groups page. One pill per sport that has a Group. When the pills don't fit, the row scrolls sideways, shows left/right arrow buttons, and fades the pills out toward the arrows. |
| **Group card** | One Group's tile on the Groups page: Group image, sport, name, location, description, and two buttons, **View Group** (opens the Group page) and **Join**. On Groups the viewer joined, the card shows a **Member** badge and **Leave** instead of Join. On the Group Owner's own Groups, it shows a **Your Group** badge and **Edit Group** instead. Site Admins also get an **Edit Group** icon on every other card. The Group's links live on the Group page, not the card. |
| **Group page** | A page dedicated to a single Group (e.g. `/groups/old-goat-track-club`), opened from its Group card. Shows the Group banner across the top, then the Group's public info and Group links, then the members-only area. |
| **Group links** | Up to 3 links on a Group page, each with a label and a URL: the Group's website or socials (Instagram, Strava, ...). Shown with an icon for the site they point to. The Group Owner adds them when adding or editing a Group. |
| **Group image** | An optional picture of the Group, shown on the Group card (the `image` field). **(planned, Group Images)** The Group Owner uploads it when adding or editing a Group, and it also shows on the Group page. Without one, the default Group image is used. |
| **Group banner** | An optional wide image shown across the top of the Group page (the `banner` field). Without one, the Group page uses a plain branded banner with the default Group image. **(planned, Group Images)** The Group Owner uploads it. |
| **Group gallery** | **(planned, Group Gallery)** A small set of photos the Group Owner uploads to the Group page so people can get a feel for the Group. |
| **Default Group image** | The fallback when a Group has no Group image (and, once planned features ship, no Group banner): the Old Goat logo at [public/logos/OGTC_OGoatG_KC.svg](../public/logos/OGTC_OGoatG_KC.svg). |
| **Sport list** | The set list of sports a Group Owner picks from when adding or editing a Group, with **Other** always last. Lives in `src/data/sports.ts`. |
| **Public info** | The parts of a Group anyone can see: name, sport, location, description, tags, Group links, Group image, and Group banner. |
| **Members-only content** | The parts of a Group page only Members (and the Group Owner) can see: Next up, Latest Announcements, the Calendar's Events, and the Members list. Loaded on the server only for Members, never sent to anyone else. Visitors and non-member Users see the **join prompt** in its place, plus locked, grayed-out versions of the other cards. |
| **Join prompt** | The "See what's next, and who's going" card non-members see where Next up would be, with **Join Group** (or **Sign in to join** for Visitors). |
| **Members list** | The **Members** card on a Group page: avatars (profile photos, or initials) for the Owner and every Member, and **See all**, which opens a dialog of display names (the Owner and "You" marked). Display names only, never contact info. Members can't hide themselves from it. |
| **Join** | The action a User takes to become a Member of a Group, from its Group card or Group page. Instant, with no approval. Visitors are asked to sign in first. Joining also subscribes them to that Group's Notifications. We use "join" rather than "subscribe" in the UI and code. |
| **Leave** | The opposite of Join, offered to Members in its place. Takes effect right away and stops membership and Notifications. The Owner can't leave their own Group. |
| **Public Group** | **(planned, Private Groups)** A Group anyone can join instantly. The default. |
| **Private Group** | **(planned, Private Groups)** A Group Users can't join directly: they become Members by accepting an **Invite** from the Owner or by sending a **Request to join** that the Owner approves. |
| **Invite** | **(planned, Private Groups)** An Owner's offer to a User to join a private Group. They become a Member when they accept. |
| **Request to join** | **(planned, Private Groups)** A User's ask to join a private Group, which the Owner approves or declines. Replaces **Join** on private Groups. |

## Group content (planned)

| Term | Meaning |
| --- | --- |
| **Announcement** | A post from a Group (news, updates, reminders). Sent to Members as a Notification. |
| **Event** | Something with a date/time and usually a location (a workout, race, social). Sent to Members as a Notification. |
| **Past Events** | **(planned, Past Events)** The list of Events a Group has already held, newest first, opened from the Group page. |
| **Calendar** | The month view on a Group page, today outlined. Members step through months; non-members see this month locked. **(planned, Events & Calendar)** It marks days with Events and lists the upcoming ones. |
| **Next up** | The navy card at the top of the members-only area. **(planned, Events & Calendar)** Shows the next Event; until then it says there are none yet. |

## Accounts

| Term | Meaning |
| --- | --- |
| **Sign up** | Creating an account at `/sign-up` (email code, password, or Google). Collects the email used for Notifications and an optional first and last name. Phone numbers come later. |
| **Sign in / Sign out** | Starting and ending a session. "Signed in" = User, "signed out" = Visitor. |
| **Profile** | `/profile`, where a User manages their account, in four sections with their own pages: **Account** (profile photo and name), **Sign-in & security** (email, password, Google), **My Groups**, and **Notifications**. Opened from the avatar menu. |
| **Avatar menu** | The signed-in User's menu in the Header, opened from their photo or initials: Profile, My Groups, Notifications, **Admin** (Site Admins only), and Sign out. |
| **Profile photo** | An optional picture a User uploads on their Profile, shown in the avatar menu, on the Profile, and in Members lists. Without one, their initials are shown. |
| **My Groups** | The section of the Profile (`/profile/groups`) listing the Groups a User owns or joined, filtered by All, Owned, or Joined. |
| **Display name** | How a User is shown to others: their first and last name, or "Old Goat" if they set none. Never their email or other contact info. |

## Notifications (planned)

| Term | Meaning |
| --- | --- |
| **Notification** | A message sent to a Member when their Group posts an Announcement or Event. |
| **Notification channel** | How a Notification is delivered: **email** or **text (SMS)**. Email only for the January release; Users already choose it on their Profile. |

## Current site (exists today)

| Term | Meaning |
| --- | --- |
| **Home page** | `/`. Made of sections: Hero, Mission, I Am Now, Merch, Community, Socials. |
| **Section** | One of the stacked blocks on the Home page, each a component in [src/components/home/](../src/components/home/). |
| **Contact page** | `/contact`. A form sent through Formspree. |
| **Header / Footer** | Site-wide navigation and footer, shown on every page. Nav links live in [src/data/navLinks.ts](../src/data/navLinks.ts). |
| **Theme** | Brand colors and MUI settings in [src/theme.ts](../src/theme.ts). |
