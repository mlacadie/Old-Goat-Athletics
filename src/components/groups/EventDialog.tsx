'use client'

import { useState, useTransition, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { editEvent, postEvent, removeEvent, setEventCancelled } from '../../app/groups/eventActions'
import type { DateKey } from '../../lib/calendar'
import { EVENT_LIMITS, PAST_DATE_ERROR, type EventFormErrors } from '../../lib/eventForm'
import type { GroupEvent } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import { initialWhen, isBefore, setWhenFormData } from './eventWhen'
import EventWhenFields from './EventWhenFields'

/** Which confirmation is open over the form, if any. */
type Confirming = 'cancel' | 'delete' | null

/**
 * The Event form (design D), for the Owner and Site Admins: Title, Date, Starts, Ends (optional),
 * Location (optional), and Details (optional). Empty to add an Event, filled in to edit `event`, which also offers
 * Cancel this Event (or Restore Event) and Delete, each after asking. The page refreshes with the
 * change once the server saves. Fills the screen on phones.
 */
export default function EventDialog({
  groupId,
  event,
  today,
  open,
  onClose,
}: {
  groupId: string
  event?: GroupEvent
  today: DateKey
  open: boolean
  onClose: () => void
}) {
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const [errors, setErrors] = useState<EventFormErrors>({})
  // The dialog mounts fresh each time it opens (see GroupEventsProvider), so this starts from `event`.
  const [when, setWhen] = useState(() => initialWhen(event))
  const [confirming, setConfirming] = useState<Confirming>(null)
  const [confirmError, setConfirmError] = useState<string>()
  const [isSaving, startTransition] = useTransition()
  const [isConfirming, startConfirmTransition] = useTransition()
  const busy = isSaving || isConfirming

  // An Event from last night that's still going keeps its date, so the rest of it can be edited.
  const minDate = event && event.date < today ? event.date : today

  const close = () => {
    if (!busy) onClose()
  }

  const handleSubmit = (submitted: FormEvent<HTMLFormElement>) => {
    submitted.preventDefault()
    // The picker only marks a past date red; stop here rather than save an Event nobody would see.
    if (isBefore(when, minDate)) {
      setErrors({ date: PAST_DATE_ERROR })
      return
    }
    const formData = new FormData(submitted.currentTarget)
    setWhenFormData(formData, when)
    startTransition(async () => {
      try {
        const result = await (event ? editEvent(groupId, event.id, formData) : postEvent(groupId, formData))
        if (Object.keys(result.errors).length === 0) onClose()
        else setErrors(result.errors)
      } catch {
        setErrors({ form: 'Couldn’t save the Event. Please try again.' })
      }
    })
  }

  const closeConfirm = () => {
    setConfirmError(undefined)
    setConfirming(null)
  }

  /** Runs a change from a confirmation (or Restore), then closes the form. */
  const change = (save: () => Promise<void>, failure: string) => {
    setConfirmError(undefined)
    setErrors({})
    startConfirmTransition(async () => {
      try {
        await save()
        setConfirming(null)
        onClose()
      } catch {
        if (confirming) setConfirmError(failure)
        else setErrors({ form: failure })
      }
    })
  }

  const fieldProps = (field: keyof EventFormErrors) => ({
    name: field,
    error: Boolean(errors[field]),
    helperText: errors[field],
  })

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="sm" fullScreen={fullScreen} aria-labelledby="event-dialog-title">
      <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'contents' }}>
        <DialogTitle id="event-dialog-title" variant="h4" component="h2" sx={{ pr: 7, fontSize: '2rem' }}>
          {event ? 'Edit Event' : 'New Event'}
        </DialogTitle>
        <IconButton
          aria-label="Close"
          onClick={close}
          disabled={busy}
          sx={{ position: 'absolute', right: 8, top: 8, width: 44, height: 44 }}
        >
          <CloseIcon />
        </IconButton>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              {...fieldProps('title')}
              label="Title"
              required
              fullWidth
              defaultValue={event?.title}
              placeholder="Track workout, 5K, holiday social…"
              slotProps={{ htmlInput: { maxLength: EVENT_LIMITS.title } }}
            />
            <EventWhenFields when={when} onChange={setWhen} errors={errors} minDate={minDate} />
            <TextField
              {...fieldProps('location')}
              label="Location (optional)"
              fullWidth
              defaultValue={event?.location}
              slotProps={{ htmlInput: { maxLength: EVENT_LIMITS.location } }}
            />
            <TextField
              {...fieldProps('description')}
              label="Details (optional)"
              fullWidth
              multiline
              minRows={3}
              defaultValue={event?.description}
              placeholder="The workout, what to bring, where to park…"
              slotProps={{ htmlInput: { maxLength: EVENT_LIMITS.description } }}
            />
            {errors.form && <Alert severity="error">{errors.form}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions disableSpacing sx={{ px: 3, py: 2, flexWrap: 'wrap', gap: 1 }}>
          {event && (
            <Stack direction="row" spacing={0.5} sx={{ mr: 'auto' }}>
              {event.cancelled ? (
                <Button
                  onClick={() => change(() => setEventCancelled(groupId, event.id, false), 'Couldn’t restore the Event. Please try again.')}
                  disabled={busy}
                  sx={{ minHeight: 44 }}
                >
                  Restore Event
                </Button>
              ) : (
                <Button onClick={() => setConfirming('cancel')} disabled={busy} color="error" sx={{ minHeight: 44 }}>
                  Cancel this Event
                </Button>
              )}
              <Button onClick={() => setConfirming('delete')} disabled={busy} color="error" sx={{ minHeight: 44 }}>
                Delete
              </Button>
            </Stack>
          )}
          <Button onClick={close} disabled={busy} sx={{ minHeight: 44 }}>
            {event ? 'Discard changes' : 'Cancel'}
          </Button>
          <Button type="submit" variant="contained" disabled={busy} sx={{ minHeight: 44 }}>
            {isSaving ? 'Saving…' : event ? 'Save' : 'Post Event'}
          </Button>
        </DialogActions>
      </Box>

      {event && (
        <>
          <ConfirmDialog
            open={confirming === 'cancel'}
            title="Cancel this Event?"
            confirmLabel={isConfirming ? 'Cancelling…' : 'Cancel Event'}
            dismissLabel="Keep Event"
            pending={isConfirming}
            error={confirmError}
            onConfirm={() => change(() => setEventCancelled(groupId, event.id, true), 'Couldn’t cancel the Event. Please try again.')}
            onClose={closeConfirm}
          >
            &ldquo;{event.title}&rdquo; stays on the Calendar, marked cancelled, so Members know it&rsquo;s off. You can
            restore it later.
          </ConfirmDialog>
          <ConfirmDialog
            open={confirming === 'delete'}
            title="Delete Event?"
            confirmLabel={isConfirming ? 'Deleting…' : 'Delete Event'}
            pending={isConfirming}
            error={confirmError}
            onConfirm={() => change(() => removeEvent(groupId, event.id), 'Couldn’t delete the Event. It may have been deleted already; refresh the page to check.')}
            onClose={closeConfirm}
          >
            &ldquo;{event.title}&rdquo; will be removed for good. To let Members know it&rsquo;s off, cancel it instead.
          </ConfirmDialog>
        </>
      )}
    </Dialog>
  )
}
