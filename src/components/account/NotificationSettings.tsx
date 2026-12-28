'use client'

import { useState, useTransition } from 'react'
import { Alert, Box, Divider, FormControlLabel, Switch, Typography } from '@mui/material'
import { updateEmailNotifications, updateGroupMuted } from '../../app/profile/actions'
import type { JoinedGroup } from '../../types/group'
import SettingsCard from './SettingsCard'

interface SavingSwitchProps {
  label: string
  initialChecked: boolean
  disabled?: boolean
  onSave: (checked: boolean) => Promise<void>
}

/** A switch that saves as soon as it's flipped, and flips back with a message if that fails. */
function SavingSwitch({ label, initialChecked, disabled = false, onSave }: SavingSwitchProps) {
  const [checked, setChecked] = useState(initialChecked)
  const [saveFailed, setSaveFailed] = useState(false)
  const [isSaving, startTransition] = useTransition()

  const handleChange = (next: boolean) => {
    setChecked(next)
    setSaveFailed(false)
    startTransition(async () => {
      try {
        await onSave(next)
      } catch {
        setChecked(!next)
        setSaveFailed(true)
      }
    })
  }

  return (
    <Box>
      <FormControlLabel
        control={
          <Switch
            checked={checked}
            onChange={(event) => handleChange(event.target.checked)}
            disabled={disabled || isSaving}
          />
        }
        label={label}
        sx={{ minHeight: 44 }}
      />
      {saveFailed && (
        <Alert severity="error" sx={{ my: 1 }}>
          Couldn&rsquo;t save that change. Please try again.
        </Alert>
      )}
    </Box>
  )
}

interface Props {
  initialEmailNotifications: boolean
  /** The Groups the User joined, each with its own switch. */
  groups: JoinedGroup[]
}

/** The Notifications section of the Profile: whether a User gets email at all, and from which Groups they joined. */
export default function NotificationSettings({ initialEmailNotifications, groups }: Props) {
  const [emailNotifications, setEmailNotifications] = useState(initialEmailNotifications)

  const saveEmailNotifications = async (enabled: boolean) => {
    await updateEmailNotifications(enabled)
    setEmailNotifications(enabled)
  }

  return (
    <SettingsCard
      title="Notifications"
      description="We email you when your Groups post an Announcement or Event, or when an Event changes. If you own a Group, we also email you when it’s reviewed or someone asks to join."
    >
      <SavingSwitch label="Email me" initialChecked={initialEmailNotifications} onSave={saveEmailNotifications} />
      {groups.length > 0 && (
        <>
          <Divider sx={{ my: 2.5 }} />
          <Typography component="h3" sx={{ fontWeight: 700, mb: 0.5 }}>
            Groups you joined
          </Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem', mb: 1 }}>
            Turn one off to mute it. You stay a Member.
          </Typography>
          {groups.map((group) => (
            <SavingSwitch
              key={group.id}
              label={group.name}
              initialChecked={!group.muted}
              disabled={!emailNotifications}
              onSave={(enabled) => updateGroupMuted(group.id, !enabled)}
            />
          ))}
        </>
      )}
    </SettingsCard>
  )
}
