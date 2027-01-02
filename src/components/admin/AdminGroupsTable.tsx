'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { deleteGroupAsAdmin } from '../../app/admin/actions'
import { editGroupPath, groupPath } from '../../data/groups'
import { colors } from '../../theme'
import type { AdminGroup, GroupStatus } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import GroupApprovalButtons from './GroupApprovalButtons'

const actionButtonSx = { minHeight: 44, minWidth: 0, px: 1.5 }

/**
 * Asks before deleting `group`. `group` stays set after `open` turns false, so the dialog keeps its
 * text while it fades out. The page refreshes without the Group once the server saves.
 */
function DeleteGroupDialog({
  group,
  open,
  onClose,
}: {
  group: AdminGroup | null
  open: boolean
  onClose: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string>()

  const close = () => {
    setError(undefined)
    onClose()
  }

  const confirm = () => {
    if (!group) return
    setError(undefined)
    startTransition(async () => {
      try {
        await deleteGroupAsAdmin(group.id)
        onClose()
      } catch {
        setError('Couldn’t delete this Group. It may have been deleted already; refresh the page to check.')
      }
    })
  }

  return (
    <ConfirmDialog
      open={open}
      title="Delete Group?"
      confirmLabel={isPending ? 'Deleting…' : 'Delete Group'}
      pending={isPending}
      error={error}
      onConfirm={confirm}
      onClose={close}
    >
      {group?.name} and its Group page will be removed for good, and every Member will lose their Membership.
      This can&rsquo;t be undone.
    </ConfirmDialog>
  )
}

/** Marks a Group in the full list that isn't approved, so it isn't mistaken for a listed one. */
function StatusChip({ status }: { status: Exclude<GroupStatus, 'approved'> }) {
  return status === 'pending' ? (
    <Chip label="Waiting for approval" size="small" sx={{ bgcolor: 'rgba(201,152,47,0.2)', color: colors.navyDarker, fontWeight: 700 }} />
  ) : (
    <Chip label="Not approved" size="small" color="error" variant="outlined" sx={{ fontWeight: 700 }} />
  )
}

/** Marks a Group whose Owner's account was deleted, so a Site Admin can decide what to do with it. */
function NoOwnerChip() {
  return <Chip label="No Owner" size="small" color="error" variant="outlined" sx={{ fontWeight: 700 }} />
}

interface Props {
  groups: AdminGroup[]
  /** `review`: Groups waiting for approval, with Approve and Reject. `manage`: every Group, with Edit and Delete. */
  mode: 'review' | 'manage'
  /** Shown instead of the table when `groups` is empty. */
  emptyMessage: string
  /** Names the table for screen readers. */
  label: string
}

/** A table of Groups on the Admin page: name, sport, location, Owner, date added, and actions. */
export default function AdminGroupsTable({ groups, mode, emptyMessage, label }: Props) {
  const [deleting, setDeleting] = useState<AdminGroup | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  if (groups.length === 0) {
    return <Typography sx={{ color: 'text.secondary' }}>{emptyMessage}</Typography>
  }

  return (
    <>
      <TableContainer component={Paper} elevation={0} sx={{ border: `1px solid ${colors.grayLight}`, borderRadius: 3.5 }}>
        <Table aria-label={label} sx={{ minWidth: 760 }}>
          <TableHead>
            <TableRow>
              <TableCell>Group</TableCell>
              <TableCell>Location</TableCell>
              <TableCell>Owner</TableCell>
              <TableCell>Added</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {groups.map((group) => (
              <TableRow key={group.id}>
                <TableCell>
                  <Typography sx={{ fontWeight: 700, color: colors.navyDarker }}>{group.name}</Typography>
                  <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>{group.sport}</Typography>
                  {mode === 'manage' && group.status !== 'approved' && (
                    <Box sx={{ mt: 0.75 }}>
                      <StatusChip status={group.status} />
                    </Box>
                  )}
                </TableCell>
                <TableCell>{group.location || '–'}</TableCell>
                <TableCell>{group.ownerName ?? <NoOwnerChip />}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{group.added}</TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', alignItems: 'flex-start' }}>
                    <Button
                      component={Link}
                      href={groupPath(group.id)}
                      aria-label={`View ${group.name}`}
                      sx={actionButtonSx}
                    >
                      View
                    </Button>
                    {mode === 'review' ? (
                      <GroupApprovalButtons groupId={group.id} groupName={group.name} canReject />
                    ) : (
                      <>
                        <Button
                          component={Link}
                          href={editGroupPath(group.id)}
                          aria-label={`Edit ${group.name}`}
                          sx={actionButtonSx}
                        >
                          Edit
                        </Button>
                        <Button
                          color="error"
                          onClick={() => {
                            setDeleting(group)
                            setConfirmOpen(true)
                          }}
                          aria-label={`Delete ${group.name}`}
                          sx={actionButtonSx}
                        >
                          Delete
                        </Button>
                      </>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <DeleteGroupDialog group={deleting} open={confirmOpen} onClose={() => setConfirmOpen(false)} />
    </>
  )
}
