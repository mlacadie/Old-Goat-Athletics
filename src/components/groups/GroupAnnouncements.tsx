'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { Alert, Box, Button, Collapse, Skeleton, Stack, TextField, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { editAnnouncement, postAnnouncement, removeAnnouncement } from '../../app/groups/announcementActions'
import { ANNOUNCEMENT_LIMITS, type AnnouncementFormErrors, type AnnouncementFormResult } from '../../lib/announcementForm'
import { colors } from '../../theme'
import type { Announcement } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import LockedNote from './LockedNote'
import { panelSx } from './styles'

/** How many Announcements show in full before the list scrolls inside its own box. */
const VISIBLE_ANNOUNCEMENTS = 5

/** A smaller `panelSx` card, for one Announcement or the empty state. */
const cardSx = { ...panelSx, borderRadius: '14px', py: 2.25 } as const

/**
 * Defined once, so React calls it only when the field first appears: opening a form puts the cursor
 * in its title. Without scrolling, which would jerk the page while the new form slides open.
 */
const focusOnMount = (input: HTMLInputElement | null) => input?.focus({ preventScroll: true })

/** Placeholder bars for one Announcement. Always the same, so they say nothing about the real ones. */
function AnnouncementSkeleton({ titleWidth }: { titleWidth: string }) {
  return (
    <Stack direction="row" useFlexGap spacing={2} sx={{ ...cardSx, flexWrap: 'wrap' }}>
      <Skeleton animation={false} variant="text" width={48} sx={{ fontSize: '0.85rem' }} />
      <Box sx={{ flex: '1 1 280px' }}>
        <Skeleton animation={false} variant="text" width={titleWidth} sx={{ fontSize: '1.05rem' }} />
        <Skeleton animation={false} variant="text" width="100%" />
        <Skeleton animation={false} variant="text" width="80%" />
      </Box>
    </Stack>
  )
}

/**
 * The Title and Message form, for a new Announcement or an edit. `save` runs the server action; on
 * success the form calls `onDone` (the page refreshes with the change), otherwise it shows the
 * errors and keeps what was typed.
 */
function AnnouncementForm({
  announcement,
  submitLabel,
  save,
  onDone,
}: {
  announcement?: Announcement
  submitLabel: string
  save: (formData: FormData) => Promise<AnnouncementFormResult>
  onDone: () => void
}) {
  const [errors, setErrors] = useState<AnnouncementFormErrors>({})
  const [isSaving, startTransition] = useTransition()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      try {
        const result = await save(formData)
        if (Object.keys(result.errors).length === 0) onDone()
        else setErrors(result.errors)
      } catch {
        setErrors({ form: 'Couldn’t save the Announcement. Please try again.' })
      }
    })
  }

  return (
    <Stack
      component="form"
      onSubmit={handleSubmit}
      noValidate
      aria-label={announcement ? `Edit ${announcement.title}` : 'New Announcement'}
      spacing={2}
      sx={{ ...cardSx, py: 2.5, borderColor: colors.navy }}
    >
      <TextField
        name="title"
        label="Title"
        required
        fullWidth
        defaultValue={announcement?.title}
        inputRef={focusOnMount}
        error={Boolean(errors.title)}
        helperText={errors.title}
        slotProps={{ htmlInput: { maxLength: ANNOUNCEMENT_LIMITS.title } }}
      />
      <TextField
        name="body"
        label="Message"
        required
        fullWidth
        multiline
        minRows={3}
        defaultValue={announcement?.body}
        error={Boolean(errors.body)}
        helperText={errors.body}
        slotProps={{ htmlInput: { maxLength: ANNOUNCEMENT_LIMITS.body } }}
      />
      {errors.form && <Alert severity="error">{errors.form}</Alert>}
      <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography sx={{ flex: '1 1 200px', color: 'text.secondary', fontSize: '0.85rem' }}>
          {announcement ? 'Members will see it marked as edited.' : 'Members see it at the top of the list.'}
        </Typography>
        <Button onClick={onDone} disabled={isSaving} sx={{ minHeight: 44 }}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={isSaving} sx={{ minHeight: 44 }}>
          {isSaving ? 'Saving…' : submitLabel}
        </Button>
      </Stack>
    </Stack>
  )
}

/**
 * One Announcement. The Owner and Site Admins (`canManage`) also get Edit, which turns the card into
 * the form, and Delete, which asks first.
 */
function AnnouncementCard({
  groupId,
  announcement,
  canManage,
}: {
  groupId: string
  announcement: Announcement
  canManage: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string>()
  const [isDeleting, startTransition] = useTransition()

  if (editing) {
    return (
      <li>
        <AnnouncementForm
          announcement={announcement}
          submitLabel="Save"
          save={(formData) => editAnnouncement(groupId, announcement.id, formData)}
          onDone={() => setEditing(false)}
        />
      </li>
    )
  }

  const closeConfirm = () => {
    setDeleteError(undefined)
    setConfirmOpen(false)
  }

  const confirmDelete = () => {
    setDeleteError(undefined)
    startTransition(async () => {
      try {
        await removeAnnouncement(groupId, announcement.id)
        setConfirmOpen(false)
      } catch {
        setDeleteError('Couldn’t delete this Announcement. It may have been deleted already; refresh the page to check.')
      }
    })
  }

  return (
    <Stack component="li" direction="row" useFlexGap spacing={2} sx={{ ...cardSx, flexWrap: 'wrap' }}>
      <Typography sx={{ flex: '0 0 64px', color: 'text.secondary', fontSize: '0.85rem', fontWeight: 600, pt: '2px' }}>
        {announcement.date}
        {announcement.edited && (
          <Box component="span" sx={{ display: 'block', fontWeight: 500 }}>
            edited
          </Box>
        )}
      </Typography>
      <Box component="article" sx={{ flex: '1 1 280px', minWidth: 0 }}>
        <Typography component="h3" sx={{ fontSize: '1.05rem', fontWeight: 700, overflowWrap: 'anywhere' }}>
          {announcement.title}
        </Typography>
        <Typography
          sx={{ mt: 0.5, color: '#2b3442', fontSize: '0.95rem', lineHeight: 1.6, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
        >
          {announcement.body}
        </Typography>
      </Box>
      {canManage && (
        <Stack direction="row" spacing={0.5} sx={{ alignSelf: 'flex-start', ml: 'auto' }}>
          <Button
            onClick={() => setEditing(true)}
            aria-label={`Edit ${announcement.title}`}
            sx={{ minHeight: 44, px: 1.5 }}
          >
            Edit
          </Button>
          <Button
            onClick={() => setConfirmOpen(true)}
            aria-label={`Delete ${announcement.title}`}
            color="error"
            sx={{ minHeight: 44, px: 1.5 }}
          >
            Delete
          </Button>
          <ConfirmDialog
            open={confirmOpen}
            title="Delete Announcement?"
            confirmLabel={isDeleting ? 'Deleting…' : 'Delete'}
            pending={isDeleting}
            error={deleteError}
            onConfirm={confirmDelete}
            onClose={closeConfirm}
          >
            &ldquo;{announcement.title}&rdquo; will be removed for good, and Members won&rsquo;t see it anymore.
          </ConfirmDialog>
        </Stack>
      )}
    </Stack>
  )
}

/**
 * The Announcements, newest first. Up to `VISIBLE_ANNOUNCEMENTS` show in full; past that the list
 * scrolls inside a box about that tall, so the page stays short but every Announcement is a scroll
 * away. The box can take keyboard focus, so it scrolls with the arrow keys too.
 */
function AnnouncementList({
  groupId,
  announcements,
  canManage,
}: {
  groupId: string
  announcements: Announcement[]
  canManage: boolean
}) {
  const list = (
    <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {announcements.map((announcement) => (
        <AnnouncementCard key={announcement.id} groupId={groupId} announcement={announcement} canManage={canManage} />
      ))}
    </Stack>
  )
  if (announcements.length <= VISIBLE_ANNOUNCEMENTS) return list

  return (
    <>
      <Box
        role="region"
        aria-label={`All ${announcements.length} Announcements`}
        tabIndex={0}
        sx={{
          maxHeight: { xs: '34rem', md: '38rem' },
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          pr: 1,
          borderRadius: '14px',
          '&:focus-visible': { outline: `2px solid ${colors.navy}`, outlineOffset: 2 },
        }}
      >
        {list}
      </Box>
      <Typography sx={{ color: 'text.secondary', fontSize: '0.85rem', textAlign: 'center' }}>
        {announcements.length} Announcements. Scroll for older ones.
      </Typography>
    </>
  )
}

/**
 * Latest Announcements on the Group page, newest first: every one the Group has posted, in a
 * scrolling list once there are more than a few. The Owner and Site Admins (`canManage`) also get
 * New Announcement, which slides the form open above the list, and Edit and Delete on each one.
 * Non-members (`list` is null) see grayed-out placeholders and a lock note.
 */
export default function GroupAnnouncements({
  groupId,
  list,
  canManage,
}: {
  groupId: string
  list: Announcement[] | null
  canManage: boolean
}) {
  const [composing, setComposing] = useState(false)

  return (
    <Stack component="section" aria-labelledby="announcements-heading" spacing={1.25}>
      <div>
        <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', minHeight: 44 }}>
          <Typography id="announcements-heading" component="h2" sx={{ m: 0, mr: 'auto', fontSize: '1.25rem', fontWeight: 700 }}>
            Latest Announcements
          </Typography>
          {canManage && list && !composing && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setComposing(true)} sx={{ minHeight: 44 }}>
              New Announcement
            </Button>
          )}
        </Stack>
        {/*
          Slides open under the heading, and away again on Cancel or Post. The gap above the form is
          padding inside the Collapse, so it slides with the form instead of appearing all at once.
          Unmounted when closed, so it opens empty.
        */}
        {canManage && list && (
          <Collapse in={composing} unmountOnExit>
            <Box sx={{ pt: 1.25 }}>
              <AnnouncementForm
                submitLabel="Post"
                save={(formData) => postAnnouncement(groupId, formData)}
                onDone={() => setComposing(false)}
              />
            </Box>
          </Collapse>
        )}
      </div>

      {list === null ? (
        <>
          <Stack spacing={1.25} aria-hidden="true">
            <AnnouncementSkeleton titleWidth="55%" />
            <AnnouncementSkeleton titleWidth="40%" />
          </Stack>
          <LockedNote>Announcements show here for Members</LockedNote>
        </>
      ) : (
        <>
          {/* Stays while the form is open, so nothing below the form jumps as it slides. */}
          {list.length === 0 && (
            <Box sx={cardSx}>
              <Typography sx={{ fontWeight: 700 }}>No Announcements yet</Typography>
              <Typography sx={{ color: 'text.secondary', fontSize: '0.95rem', lineHeight: 1.6, mt: 0.5 }}>
                {canManage
                  ? 'Post news, updates, and reminders for your Members here.'
                  : 'News, updates, and reminders from the Group show up here.'}
              </Typography>
            </Box>
          )}
          {list.length > 0 && <AnnouncementList groupId={groupId} announcements={list} canManage={canManage} />}
        </>
      )}
    </Stack>
  )
}
