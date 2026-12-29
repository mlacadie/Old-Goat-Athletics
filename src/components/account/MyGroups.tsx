'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Box,
  Button,
  Chip,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { groupPath } from '../../data/groups'
import type { MyGroup } from '../../types/group'
import MemberChip from '../groups/MemberChip'
import YourGroupChip from '../groups/YourGroupChip'
import SettingsCard from './SettingsCard'

type Filter = 'all' | 'owned' | 'joined'

const EMPTY_MESSAGES: Record<Filter, string> = {
  all: 'You haven’t joined or added any Groups yet.',
  owned: 'You haven’t added a Group yet.',
  joined: 'You haven’t joined any Groups yet.',
}

function matchesFilter(group: MyGroup, filter: Filter): boolean {
  if (filter === 'owned') return group.isOwner
  if (filter === 'joined') return !group.isOwner
  return true
}

/** Says when one of the User's own Groups isn't listed yet (Group Approval), or wasn't approved. */
function ApprovalChip({ status }: { status: MyGroup['status'] }) {
  if (status === 'pending') {
    return <Chip label="Waiting for approval" size="small" sx={{ bgcolor: 'rgba(201,152,47,0.2)', fontWeight: 700 }} />
  }
  if (status === 'rejected') {
    return <Chip label="Not approved" size="small" color="error" variant="outlined" sx={{ fontWeight: 700 }} />
  }
  return null
}

/** The My Groups section of the Profile: the Groups a User owns or has joined, filterable by which. */
export default function MyGroups({ groups }: { groups: MyGroup[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const shown = groups.filter((group) => matchesFilter(group, filter))

  return (
    <SettingsCard title="My Groups" description="The Groups you own and the ones you’ve joined.">
      <ToggleButtonGroup
        exclusive
        size="small"
        value={filter}
        onChange={(_event, value: Filter | null) => {
          if (value) setFilter(value)
        }}
        aria-label="Show Groups"
        sx={{ mb: 1.5, '& .MuiToggleButton-root': { minWidth: 44, minHeight: 44, px: 2 } }}
      >
        <ToggleButton value="all">All</ToggleButton>
        <ToggleButton value="owned">Owned</ToggleButton>
        <ToggleButton value="joined">Joined</ToggleButton>
      </ToggleButtonGroup>
      {shown.length === 0 ? (
        <Box sx={{ py: 2 }}>
          <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>{EMPTY_MESSAGES[filter]}</Typography>
          <Button component={Link} href="/groups" variant="contained">
            Browse Groups
          </Button>
        </Box>
      ) : (
        <List disablePadding>
          {shown.map((group) => (
            <ListItemButton key={group.id} component={Link} href={groupPath(group.id)} sx={{ borderRadius: 2, gap: 2 }}>
              <ListItemText
                primary={group.name}
                secondary={[group.sport, group.location].filter(Boolean).join(' · ')}
                slotProps={{ primary: { sx: { fontWeight: 700 } } }}
              />
              <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <ApprovalChip status={group.status} />
                {group.isOwner ? <YourGroupChip tone="light" /> : <MemberChip tone="light" />}
              </Stack>
            </ListItemButton>
          ))}
        </List>
      )}
    </SettingsCard>
  )
}
