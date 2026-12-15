'use client'

import { useState, type TransitionStartFunction } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { Button, Paper, Stack, Typography } from '@mui/material'
import { colors } from '../../theme'
import { deleteOwnedGroup } from '../../app/groups/actions'
import type { Group } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import { sectionLabelSx } from './styles'

/**
 * Under the Edit Group form: deletes the Group after asking first, then the server opens the Groups
 * page. The delete runs in the form's `startDeleteTransition`, so the form can disable Save while it
 * runs, and Delete stays disabled while the form is `saving`.
 */
export default function DeleteGroupSection({
  group,
  saving,
  deleting,
  startDeleteTransition,
}: {
  group: Pick<Group, 'id' | 'name'>
  saving: boolean
  deleting: boolean
  startDeleteTransition: TransitionStartFunction
}) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()

  const close = () => {
    setError(undefined)
    setOpen(false)
  }

  const confirm = () => {
    setError(undefined)
    startDeleteTransition(async () => {
      try {
        await deleteOwnedGroup(group.id)
      } catch (caught) {
        // Deleting ends in the action's redirect(), which rejects here. Let Next handle it.
        unstable_rethrow(caught)
        setError('Couldn’t delete this Group. It may have been deleted already; refresh the page to check.')
      }
    })
  }

  return (
    <Paper
      component="section"
      aria-labelledby="delete-group-label"
      elevation={0}
      sx={{ mt: 4, p: { xs: 3, md: 5 }, borderRadius: 4, border: `1px solid ${colors.grayLight}` }}
    >
      <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
        <Typography id="delete-group-label" sx={sectionLabelSx}>
          Delete this Group
        </Typography>
        <Typography sx={{ color: 'text.secondary' }}>
          Deletes it and its Group page for good. Every Member loses their Membership, and pending requests to join
          are dropped.
        </Typography>
        <Button
          variant="outlined"
          color="error"
          disabled={saving || deleting}
          onClick={() => setOpen(true)}
          sx={{ minHeight: 48 }}
        >
          Delete Group
        </Button>
      </Stack>
      <ConfirmDialog
        open={open}
        title="Delete Group?"
        confirmLabel={deleting ? 'Deleting…' : 'Delete Group'}
        pending={deleting || saving}
        error={error}
        onConfirm={confirm}
        onClose={close}
      >
        {group.name} and its Group page will be removed for good, and every Member will lose their Membership. This
        can&rsquo;t be undone.
      </ConfirmDialog>
    </Paper>
  )
}
