# Glossary

The shared vocabulary for Old Goat Athletics. When we talk about the site (in issues, commits, code, or conversations with Claude), use these terms with these meanings. If a term here stops matching reality, update this file first.

This describes the site we are building toward, not only what exists today. Terms marked **(planned)** belong to features in [ROADMAP.md](ROADMAP.md) that are not built yet. Remove the marker when the feature ships. Feature names (**Next.js Migration**, **TypeScript**, **Accounts**, **Clerk Production**, **Group Pages**, **Add a Group**, **Site Admin**, **Group Approval**, **Group Gallery**, **Joining**, **Private Groups**, **Members-only Content**, **Announcements**, **Events & Calendar**, **Past Events**, **Notifications**, **Site Redesign**, **Group View Redesign**, **Shopify Store**) are defined in the roadmap.

## People

| Term | Meaning |
| --- | --- |
| **Visitor** | Anyone browsing the site who is not signed in. Can see public pages, the Groups directory, and each Group's public info. |
| **User** | Someone with an account who is signed in. Every User is also able to do everything a Visitor can. |
| **Member** | A User who has joined a specific Group. Membership is per Group: one User can be a Member of many Groups. The Group Owner is a Member of their own Group by owning it. Members see a **Member** badge on the Group card and "You’re a Member" on the Group page. Stored in the `memberships` table. |
| **Group Owner** | The User who owns a Group, usually the one who added it. Every Group has exactly one (the `ownerId` field), unless staff deleted the Owner's account in Clerk (see **No Owner**). Sees a **Your Group** badge on their Group card and "Your Group" on the Group page, edits the Group's info and links with **Edit Group**, deletes the Group from its Edit Group page, chooses whether it is a Public or Private Group, approves or declines its Requests to join, posts, edits, and deletes its Announcements, and adds, edits, cancels, and deletes its Events. A Site Admin can also edit the Group, but never becomes its Owner. |
| **Site Admin** | Old Goat Athletics staff with the `admin` role in Clerk. Approves or rejects new Groups, can edit or delete any Group, remove its Members, manage any private Group's Requests to join and invite link, and see every Group's members-only content without joining, from the Group pages or the **Admin page**. Not a Member of a Group unless they join it. Never sees Users' emails on the site. |
| **No Owner** | How the Admin page marks a Group whose Owner's account was deleted in the Clerk dashboard. It stays up, and a Site Admin decides whether to delete it. |
| **Admin page** | `/admin`, for Site Admins only: Groups **waiting for approval** (oldest first, with **Approve** and **Reject**), then every Group, newest first, with **View**, **Edit**, and **Delete**. Linked as **Admin** in a Site Admin's avatar menu. |

"Member" always means *Member of a Group*. Someone with an account is a **User**, not a member of the site.

## Groups

| Term | Meaning |
| --- | --- |
| **Group** | A club, team, or crew listed on the site (e.g. "Old Goat Track Club"). This is the canonical term. Stored in the `groups` database table. Older copy may say "club"; it means the same thing. |
| **Groups page** | The directory at `/groups` that lists every approved Group as a card, with search, sport pills, and a state filter. |
| **Sport pills** | The row of sport filter buttons on the Groups page. One pill per sport that has a Group. When the pills don't fit, the row scrolls sideways, shows left/right arrow buttons, and fades the pills out toward the arrows. |
| **Group card** | One Group's tile on the Groups page: Group image, sport, name, location, description, and two buttons, **View Group** (opens the Group page) and **Join**. On Groups the viewer joined, the card shows a **Member** badge and **Leave** instead of Join. On the Group Owner's own Groups, it shows a **Your Group** badge and **Edit Group** instead. Private Groups get a **Private** badge, and for non-members **Join** (or **Requested**, once they asked) just opens the Group page, where they request to join. Site Admins also get an **Edit Group** icon on every other card. The Group's links live on the Group page, not the card. |
| **Group page** | A page dedicated to a single Group (e.g. `/groups/old-goat-track-club`), opened from its Group card. Shows a navy hero with the Group's name (and its Group image large on the right, when it has one), then the Group's public info and Group links, then the members-only area. On a private Group, non-members get the **private Group lock** in place of the members-only area. |
| **Group links** | Up to 3 links on a Group page, each with a label and a URL: the Group's website or socials (Instagram, Strava, ...). Shown with an icon for the site they point to. The Group Owner adds them when adding or editing a Group. |
| **Group image** | An optional picture of the Group, shown on the Group card and large on the right side of the Group page's hero (the `image` field). The Group Owner uploads it when adding or editing a Group. Without one, the default Group image is used. |
| **Group gallery** | Up to 6 photos on the Group page, after the Group image (which always comes first and doesn't count toward the 6), opened from a **Photos** button under the Group links, so people can get a feel for the Group before they join. Everyone who can see the Group page sees it, on private Groups too. The Group Owner adds, reorders, and removes photos in **Manage photos**; Site Admins can remove them there. |
| **Default Group image** | The fallback on the Group card when a Group has no Group image: the Old Goat logo at [public/logos/OGTC_OGoatG_KC.svg](../public/logos/OGTC_OGoatG_KC.svg). |
| **Sport list** | The set list of sports a Group Owner picks from when adding or editing a Group, with **Other** always last. Lives in `src/data/sports.ts`. |
| **Public info** | The parts of a Group anyone can see: name, sport, location, description, tags, Group links, Group image, and Group gallery. |
| **Members-only content** | The parts of a Group page only Members (and the Group Owner) can see: the next two weeks, Next up, Announcements, the Calendar's Events, and the Members list. Loaded on the server only for Members, never sent to anyone else. Visitors and non-member Users see the **join prompt** in its place, and nothing else of it. |
| **Private Group lock** | What non-members see below the About row of a private Group's page: a big lock, "This is a private Group", and **Request to join** (or **Accept invite** from an invite link). Nothing else about the Group. |
| **Join prompt** | The "See what's next, and who's going" card non-members see in place of the whole members-only area, with **Join Group** (or **Sign in to join** for Visitors). |
| **Members list** | The **Members** card on a Group page: the first display names in two columns, each with an avatar (profile photo, or initials), the Owner and "You" marked, and **See all**, which opens a dialog of every display name. Display names only, never contact info. Members can't hide themselves from it. |
| **Join** | The action a User takes to become a Member of a Group, from its Group card or Group page. Instant, with no approval, on Public Groups; private Groups take a Request to join or an Invite. Visitors are asked to sign in first. Joining also subscribes them to that Group's Notifications. We use "join" rather than "subscribe" in the UI and code. |
| **Leave** | The opposite of Join, offered to Members in its place. Takes effect right away and stops membership and Notifications. Leaving a private Group asks first. The Owner can't leave their own Group. |
| **Pending Group** | A new Group **waiting for approval**: not on the Groups page, can't be joined, and seen only by its Owner and Site Admins, with a notice on its Group page. Every new Group starts pending. |
| **Approved Group** | A Group a Site Admin approved (or that existed before Group Approval). Only approved Groups are listed and can be joined. |
| **Rejected Group** | A Group a Site Admin didn't approve (**Not approved** in the UI). Kept, but hidden like a pending Group; its Owner sees that it wasn't approved on its Group page. A Site Admin can still approve it. |
| **Public Group** | A Group anyone can join instantly. The default. |
| **Private Group** | A Group Users can't join directly: they become Members by accepting an **Invite** or by sending a **Request to join** that the Owner approves. Still listed on the Groups page with its public info, marked **Private**. Only the Owner switches a Group between public and private, from Add a Group or Edit Group. |
| **Invite** | An offer to join a private Group, sent as its **invite link**: the Group page plus a secret token, which the Owner copies from the card under Members on the Group page and shares however they like. Whoever opens it gets **Accept invite** and becomes a Member when they accept. **Reset link** stops old links working. |
| **Request to join** | A User's ask to join a private Group, which the Owner (or a Site Admin) approves or declines on the **Requests to join** card on the Group page. Replaces **Join** on private Groups; once sent the button reads **Requested**, and clicking it cancels. Declined Users can ask again. Stored in the `join_requests` table. |

## Group content (planned)

| Term | Meaning |
| --- | --- |
| **Announcement** | A post from a Group to its Members (news, updates, reminders): a title and a message. The Group Owner (or a Site Admin) posts, edits, and deletes them from the Group page; Members see them in **Announcements**, newest first: 5 at first, then 5 more each time they press **Load older Announcements**. Ones posted in the last 24 hours are marked **New**. Deleted 6 months after they're posted. Sent to Members as a Notification. |
| **Event** | Something a Group has on a date (a workout, race, social): a title, date, start time (optional end time), optional location, and optional details, in the Group's local time. The Group Owner (or a Site Admin) adds, edits, cancels, and deletes them from the Group page. A cancelled Event stays listed, marked cancelled, until it's deleted. Members see upcoming ones in **Next up**, and upcoming and **Past Events** on the **next two weeks** and the **Calendar**. Members get a Notification when one is added, cancelled, or restored, or its date, time, or location changes. |
| **Past Events** | Events a Group has already held. Members see them by stepping the **next two weeks** or the **Calendar** back; hovering one (or tapping it on a phone) shows its details in a tooltip. They never show in **Next up**; an Event that runs past midnight isn't past until it ends. |
| **Next two weeks** | The strip of 14 days, today first, at the top of the members-only area, above **Next up**. Today is navy. Days with Events have a solid gold outline (today too, when it has one) and show their details in a tooltip on hover; picking one shows its Event in Next up, and that day is tinted gray (today stays navy). The arrows on either end of it step two weeks back (into **Past Events**) or forward, and **Today** comes back; away from today its heading names the days shown. **Open <Month>** beside it opens the **Calendar** on the month the strip starts in. |
| **Calendar** | The month view, in a dialog opened from **Open <Month>** above Next up, in the same colors as the **next two weeks**: today navy, past days softer, days with Events outlined in gold, the day in Next up tinted gray. Hovering a day with Events shows their details in a tooltip. Members step through months, back into **Past Events** too, and the month's Events are listed under it; picking one shows it in **Next up**, closes the dialog, and moves the next two weeks to that day. |
| **Next up** | The ticket-shaped card under the **next two weeks**, the same height for most Events: a navy stub with the date, then the Event's title, time, and place. **View details** opens the Event's details in a dialog. Shows the Group's next Event that isn't cancelled, or the one picked on the strip or the **Calendar**; says there are none when there are no upcoming Events. |

## Accounts

| Term | Meaning |
| --- | --- |
| **Sign up** | Creating an account at `/sign-up` (email code, password, or Google). Collects the email used for Notifications and an optional first and last name. Phone numbers come later. |
| **Sign in / Sign out** | Starting and ending a session. "Signed in" = User, "signed out" = Visitor. |
| **Profile** | `/profile`, where a User manages their account, in four sections with their own pages: **Account** (profile photo and name), **Sign-in & security** (email, password, Google, and **Delete account**), **My Groups**, and **Notifications**. Opened from the avatar menu. |
| **Delete account** | Deletes a User's account for good, from **Sign-in & security** on the Profile. They must delete any Groups they own first. Announcements and Events they posted stay with their Group, no longer linked to them. |
| **Avatar menu** | The signed-in User's menu in the Header, opened from their photo or initials: Profile, My Groups, Notifications, **Admin** (Site Admins only), and Sign out. |
| **Profile photo** | An optional picture a User uploads on their Profile, shown in the avatar menu, on the Profile, and in Members lists. Without one, their initials are shown. |
| **My Groups** | The section of the Profile (`/profile/groups`) listing the Groups a User owns or joined, filtered by All, Owned, or Joined. The User's own Groups that are pending or rejected are marked **Waiting for approval** or **Not approved**. |
| **Display name** | How a User is shown to others: their first and last name, or "Old Goat" if they set none. Never their email or other contact info. |

## Notifications

| Term | Meaning |
| --- | --- |
| **Notification** | An email to a User about a Group. Members and the Owner get one when the Group posts an Announcement or Event, or an Event changes; the Owner also when their Group is approved or rejected, or someone asks to join. |
| **Mute** | Turning off Notifications from one Group while staying a Member, on the Profile's **Notifications** section. |
| **Unsubscribe** | Turning off all Notifications, from the link in any email (no sign-in needed) or **Email me** on the Profile. |
| **Notification channel** | How a Notification is delivered: **email** or **text (SMS)**. Email only for now; text is planned. |

## Current site (exists today)

| Term | Meaning |
| --- | --- |
| **Home page** | `/`. Made of sections: Hero, I Am Now, Merch, Community, Socials. |
| **Section** | One of the stacked blocks on the Home page, each a component in [src/components/home/](../src/components/home/). |
| **Contact page** | `/contact`. A form sent through Formspree. |
| **Header / Footer** | Site-wide navigation and footer, shown on every page. Nav links live in [src/data/navLinks.ts](../src/data/navLinks.ts). |
| **Theme** | Brand colors and MUI settings in [src/theme.ts](../src/theme.ts). |
