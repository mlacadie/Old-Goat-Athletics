'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useReverification } from '@clerk/nextjs'
import { Alert, Button, List, ListItemButton, ListItemText } from '@mui/material'
import { deleteMyAccount } from '../../app/profile/actions'
import { editGroupPath } from '../../data/groups'
import { clerkErrorMessage } from '../../lib/clerkErrors'
import type { OwnedGroup } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import SettingsCard from './SettingsCard'
import { outlinedButtonSx } from './styles'

/**
 * Deletes the User's account, at the end of the Sign-in & security section. While they own Groups, it
 * lists those to delete first instead.
 */
export default function DeleteAccountSection({ ownedGroups }: { ownedGroups: OwnedGroup[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, startTransition] = useTransition()
  const deleteAccount = useReverification(deleteMyAccount)

  const confirm = () => {
    // Close first: this dialog would keep taking focus from Clerk's confirm-it's-you dialog.
    setOpen(false)
    setError(null)
    startTransition(async () => {
      try {
        const result = await deleteAccount()
        if (result === 'deleted') {
          // A full page load, so nothing of the deleted account is left in the browser.
          window.location.assign('/')
        } else if (result === 'ownsGroups') {
          // They added a Group since this page loaded. Refreshing lists it.
          router.refresh()
        } else {
          // Clerk asks them to confirm only once, so a second refusal comes back here, whatever the types say.
          setError('Couldn’t confirm it’s you, so your account wasn’t deleted. Please try again.')
        }
      } catch (caught) {
        setError(clerkErrorMessage(caught, 'Couldn’t delete your account. Please try again.'))
      }
    })
  }

  if (ownedGroups.length > 0) {
    return (
      <SettingsCard
        title="Delete account"
        description="Every Group needs an Owner, so delete the Groups you own before deleting your account. Delete this Group is at the end of each one’s Edit Group page."
      >
        <List disablePadding>
          {ownedGroups.map((group) => (
            <ListItemButton key={group.id} component={Link} href={editGroupPath(group.id)} sx={{ borderRadius: 2, minHeight: 44 }}>
              <ListItemText primary={group.name} secondary="Edit Group" slotProps={{ primary: { sx: { fontWeight: 700 } } }} />
            </ListItemButton>
          ))}
        </List>
      </SettingsCard>
    )
  }

  return (
    <SettingsCard
      title="Delete account"
      description="Deletes your account, Profile, and Memberships for good. You’ll be asked to confirm it’s you."
    >
      <Button
        variant="outlined"
        color="error"
        disabled={isDeleting}
        onClick={() => {
          setError(null)
          setOpen(true)
        }}
        sx={{ ...outlinedButtonSx, minHeight: 44 }}
      >
        {isDeleting ? 'Deleting…' : 'Delete account'}
      </Button>
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      <ConfirmDialog
        open={open}
        title="Delete your account?"
        confirmLabel="Delete account"
        pending={isDeleting}
        onConfirm={confirm}
        onClose={() => setOpen(false)}
      >
        Your name, email, and photo will be deleted, and you&rsquo;ll leave every Group you joined. Anything you posted
        in a Group stays there without your name. This can&rsquo;t be undone.
      </ConfirmDialog>
    </SettingsCard>
  )
}
