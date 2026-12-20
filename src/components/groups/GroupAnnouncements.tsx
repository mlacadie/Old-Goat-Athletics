'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { visuallyHidden } from '@mui/utils'
import { Alert, Box, Button, Collapse, Stack, TextField, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { editAnnouncement, postAnnouncement, removeAnnouncement } from '../../app/groups/announcementActions'
import { ANNOUNCEMENT_LIFETIME_MONTHS } from '../../data/announcements'
import { ANNOUNCEMENT_LIMITS, type AnnouncementFormErrors, type AnnouncementFormResult } from '../../lib/announcementForm'
import { colors } from '../../theme'
import type { Announcement, AnnouncementFeed } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import { bodyTextColor, hairline, panelButtonSx, panelHeadingSx, panelSx } from './styles'
import { useAnnouncementFeed, type AnnouncementFeedState } from './useAnnouncementFeed'

/** A smaller `panelSx` card, for the Announcement form and the empty state. */
const cardSx = { ...panelSx, py: 2.5 } as const

/**
 * "New" before the title of an Announcement posted in the last 24 hours: dark gold on a pale gold tag
 * (passes 4.5:1). Read out as part of the title, then a pause.
 */
function NewBadge() {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        mr: 1,
        px: 0.75,
        borderRadius: '4px',
        bgcolor: '#f6ecd6',
        color: '#6b4d0c',
        fontSize: '0.75rem',
        fontWeight: 600,
        lineHeight: '1.5rem',
        verticalAlign: '2px',
      }}
    >
      New
      <Box component="span" sx={visuallyHidden}>
        :
      </Box>
    </Box>
  )
}

/** One row of the Announcements panel, with a hairline under every row but the last. */
const rowSx = { py: 2.5, '&:not(:last-of-type)': { borderBottom: hairline } } as const

/**
 * Defined once, so React calls it only when the field first appears: opening a form puts the cursor
 * in its title. Without scrolling, which would jerk the page while the new form slides open.
 */
const focusOnMount = (input: HTMLInputElement | null) => input?.focus({ preventScroll: true })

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
          {announcement
            ? 'Members will see it marked as edited.'
            : `Members see it at the top of the list. It's removed after ${ANNOUNCEMENT_LIFETIME_MONTHS} months.`}
        </Typography>
        <Button onClick={onDone} disabled={isSaving} sx={{ minHeight: 44 }}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={isSaving} sx={panelButtonSx}>
          {isSaving ? 'Saving…' : submitLabel}
        </Button>
      </Stack>
    </Stack>
  )
}

/**
 * Runs `save`, then `refresh`, so the list shows the change before the form closes. Also refreshes
 * when the server refused the whole form (`errors.form`, e.g. someone else deleted the Announcement),
 * so a card that is gone disappears instead of lingering. Not for field errors, which keep the form.
 */
function thenRefresh(
  save: (formData: FormData) => Promise<AnnouncementFormResult>,
  refresh: () => Promise<void>,
): (formData: FormData) => Promise<AnnouncementFormResult> {
  return async (formData) => {
    const result = await save(formData)
    if (Object.keys(result.errors).length === 0 || result.errors.form) await refresh()
    return result
  }
}

/**
 * One Announcement. The Owner and Site Admins (`canManage`) also get Edit, which turns the card into
 * the form, and Delete, which asks first. Both `refresh` the list once saved.
 */
function AnnouncementCard({
  groupId,
  announcement,
  canManage,
  refresh,
}: {
  groupId: string
  announcement: Announcement
  canManage: boolean
  refresh: () => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string>()
  const [isDeleting, startTransition] = useTransition()

  if (editing) {
    return (
      <Box component="li" sx={rowSx}>
        <AnnouncementForm
          announcement={announcement}
          submitLabel="Save"
          save={thenRefresh((formData) => editAnnouncement(groupId, announcement.id, formData), refresh)}
          onDone={() => setEditing(false)}
        />
      </Box>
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
      } catch {
        setDeleteError('Couldn’t delete this Announcement. It may have been deleted already.')
        // If it was, this takes the card (and this dialog) away.
        await refresh()
        return
      }
      setConfirmOpen(false)
      await refresh()
    })
  }

  return (
    <Stack component="li" direction="row" useFlexGap spacing={2} sx={{ ...rowSx, flexWrap: 'wrap' }}>
      <Typography sx={{ flex: '0 0 64px', color: 'text.secondary', fontSize: '0.85rem', pt: '3px', fontVariantNumeric: 'tabular-nums' }}>
        {announcement.date}
        {announcement.edited && (
          <Box component="span" sx={{ display: 'block' }}>
            edited
          </Box>
        )}
      </Typography>
      <Box component="article" sx={{ flex: '1 1 280px', minWidth: 0 }}>
        <Typography component="h3" sx={{ fontSize: '1rem', fontWeight: 500, overflowWrap: 'anywhere' }}>
          {announcement.isNew && <NewBadge />}
          {announcement.title}
        </Typography>
        <Typography
          sx={{ mt: 0.5, color: bodyTextColor, fontSize: '0.95rem', lineHeight: 1.6, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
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
 * The Announcements loaded so far, newest first, in one white panel. When the Group has older ones,
 * Load older Announcements under the panel adds the next page.
 */
function AnnouncementList({
  groupId,
  state,
  canManage,
}: {
  groupId: string
  state: AnnouncementFeedState
  canManage: boolean
}) {
  const { feed, loadOlder, refresh, isLoadingOlder, loadFailed } = state
  return (
    <Stack spacing={1.5}>
      <Box component="ul" aria-busy={isLoadingOlder} sx={{ ...panelSx, py: 0, listStyle: 'none', m: 0 }}>
        {feed.items.map((announcement) => (
          <AnnouncementCard
            key={announcement.id}
            groupId={groupId}
            announcement={announcement}
            canManage={canManage}
            refresh={refresh}
          />
        ))}
      </Box>
      {feed.nextCursor !== null && (
        <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
          {loadFailed && <Alert severity="error">Couldn&rsquo;t load older Announcements.</Alert>}
          <Button onClick={loadOlder} disabled={isLoadingOlder} sx={{ minHeight: 44, borderRadius: '8px' }}>
            {isLoadingOlder ? 'Loading…' : loadFailed ? 'Try again' : 'Load older Announcements'}
          </Button>
        </Stack>
      )}
    </Stack>
  )
}

/**
 * The Members' view under the heading: the New Announcement form when `composing` (the Owner and
 * Site Admins), then the list, or its empty state. Holds the loaded Announcements.
 */
function AnnouncementFeedView({
  groupId,
  initialFeed,
  canManage,
  composing,
  onComposed,
}: {
  groupId: string
  initialFeed: AnnouncementFeed
  canManage: boolean
  composing: boolean
  /** The form closed: posted or cancelled. */
  onComposed: () => void
}) {
  const state = useAnnouncementFeed(groupId, initialFeed)

  return (
    <div>
      {/*
        Slides open under the heading, and away again on Cancel or Post. The gap under the form is
        padding inside the Collapse, so it slides with the form instead of appearing all at once.
        Unmounted when closed, so it opens empty.
      */}
      {canManage && (
        <Collapse in={composing} unmountOnExit>
          <Box sx={{ pb: 1.25 }}>
            <AnnouncementForm
              submitLabel="Post"
              save={thenRefresh((formData) => postAnnouncement(groupId, formData), state.refresh)}
              onDone={onComposed}
            />
          </Box>
        </Collapse>
      )}
      <Stack spacing={1.25}>
        {/* Stays while the form is open, so nothing below the form jumps as it slides. */}
        {state.feed.items.length === 0 ? (
          <Box sx={cardSx}>
            <Typography sx={{ fontWeight: 500 }}>No Announcements yet</Typography>
            <Typography sx={{ color: 'text.secondary', fontSize: '0.95rem', lineHeight: 1.6, mt: 0.5 }}>
              {canManage
                ? 'Post news, updates, and reminders for your Members here.'
                : 'News, updates, and reminders from the Group show up here.'}
            </Typography>
          </Box>
        ) : (
          <AnnouncementList groupId={groupId} state={state} canManage={canManage} />
        )}
      </Stack>
    </div>
  )
}

/**
 * Announcements on the Group page, newest first, from the last 6 months: the first page, then Load
 * older for more (see `useAnnouncementFeed`). The Owner and Site Admins (`canManage`) also get New
 * Announcement, which slides the form open above the list, and Edit and Delete on each one. Only
 * Members, the Owner, and Site Admins see it.
 */
export default function GroupAnnouncements({
  groupId,
  feed,
  canManage,
}: {
  groupId: string
  feed: AnnouncementFeed
  canManage: boolean
}) {
  const [composing, setComposing] = useState(false)

  return (
    <Stack component="section" aria-labelledby="announcements-heading" spacing={1.5}>
      <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', minHeight: 44 }}>
        <Typography id="announcements-heading" component="h2" sx={{ ...panelHeadingSx, mr: 'auto' }}>
          Announcements
        </Typography>
        {canManage && !composing && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setComposing(true)} sx={panelButtonSx}>
            New Announcement
          </Button>
        )}
      </Stack>
      <AnnouncementFeedView
        groupId={groupId}
        initialFeed={feed}
        canManage={canManage}
        composing={composing}
        onComposed={() => setComposing(false)}
      />
    </Stack>
  )
}
