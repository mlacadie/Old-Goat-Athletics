'use client'

import { useState, useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { Button, Paper, Stack, Typography } from '@mui/material'
import { colors } from '../../theme'
import { deleteOwnedGroup } from '../../app/groups/actions'
import ConfirmDialog from '../common/ConfirmDialog'
import { sectionLabelSx } from './styles'

/**
 * Under the Edit Group form: deletes the Group after asking first. The server then opens the Groups
 * page, where the Group is no longer listed.
 */
export default function DeleteGroupSection({ groupId, groupName }: { groupId: string; groupName: string }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [isPending, startTransition] = useTransition()

  const close = () => {
    setError(undefined)
    setOpen(false)
  }

  const confirm = () => {
    setError(undefined)
    startTransition(async () => {
      try {
        await deleteOwnedGroup(groupId)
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
          Removes it from the Groups page for good. Every Member loses their Membership, and pending requests to
          join are dropped.
        </Typography>
        <Button variant="outlined" color="error" onClick={() => setOpen(true)} sx={{ minHeight: 48 }}>
          Delete Group
        </Button>
      </Stack>
      <ConfirmDialog
        open={open}
        title="Delete Group?"
        confirmLabel={isPending ? 'Deleting…' : 'Delete Group'}
        pending={isPending}
        error={error}
        onConfirm={confirm}
        onClose={close}
      >
        {groupName} and its Group page will be removed for good, and every Member will lose their Membership. This
        can&rsquo;t be undone.
      </ConfirmDialog>
    </Paper>
  )
}
