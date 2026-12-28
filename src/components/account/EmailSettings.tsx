'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { useReverification } from '@clerk/nextjs'
import type { EmailAddressResource, UserResource } from '@clerk/nextjs/types'
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material'
import { syncMyAccount } from '../../app/profile/actions'
import { clerkErrorMessage } from '../../lib/clerkErrors'
import { outlinedButtonSx, settingRowSx } from './styles'

type Step = 'view' | 'email' | 'code'

/**
 * The User's email on the Profile, and changing it: they enter the new address, we email it a
 * code, and once they enter the code it replaces the old address.
 */
export default function EmailSettings({ user }: { user: UserResource }) {
  const [step, setStep] = useState<Step>('view')
  const [newEmail, setNewEmail] = useState('')
  const [code, setCode] = useState('')
  const [pending, setPending] = useState<EmailAddressResource | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isSaving, startTransition] = useTransition()
  // Clerk may ask the User to confirm it's them (its own dialog) before these go through.
  const createEmail = useReverification((email: string) => user.createEmailAddress({ email }))
  const makePrimary = useReverification((id: string) => user.update({ primaryEmailAddressId: id }))
  const removeEmail = useReverification((address: EmailAddressResource) => address.destroy())

  const current = user.primaryEmailAddress

  const reset = () => {
    setStep('view')
    setNewEmail('')
    setCode('')
    setPending(null)
    setError(null)
  }

  const fail = (caught: unknown, fallback: string) => {
    const message = clerkErrorMessage(caught, fallback)
    if (message) setError(message)
  }

  const sendCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    startTransition(async () => {
      let address: EmailAddressResource | null = null
      try {
        address = await createEmail(newEmail.trim())
        await address.prepareVerification({ strategy: 'email_code' })
        setPending(address)
        setStep('code')
      } catch (caught) {
        // Don't leave an address we couldn't send a code to: it would block trying the same email again.
        await address?.destroy().catch(() => undefined)
        fail(caught, 'Couldn’t send a code to that email. Please try again.')
      }
    })
  }

  /** Makes the verified address the User's email, in place of the old one. Safe to retry. */
  const finish = async (verified: EmailAddressResource) => {
    try {
      await makePrimary(verified.id)
    } catch (caught) {
      fail(caught, `Couldn’t switch your email to ${verified.emailAddress}. Please try again.`)
      return
    }
    if (current && current.id !== verified.id) {
      // The new address replaces the old one. If Clerk won't remove the old one (e.g. Google
      // still uses it), it stays as a spare and does no harm.
      await removeEmail(current).catch(() => undefined)
    }
    await user.reload().catch(() => undefined)
    // The email is already changed in Clerk; if this copy fails, the webhook catches the row up.
    await syncMyAccount().catch(() => undefined)
    reset()
    setNotice(`Your email is now ${verified.emailAddress}.`)
  }

  const verify = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!pending) return
    setError(null)
    startTransition(async () => {
      // A code accepted on an earlier try can't be entered again: go straight to finishing.
      if (pending.verification.status === 'verified') {
        await finish(pending)
        return
      }
      let verified: EmailAddressResource
      try {
        verified = await pending.attemptVerification({ code: code.trim() })
      } catch (caught) {
        fail(caught, 'That code didn’t work. Check it and try again.')
        return
      }
      if (verified.verification.status !== 'verified') {
        setError('That code didn’t work. Check it and try again.')
        return
      }
      setPending(verified)
      await finish(verified)
    })
  }

  const codeAccepted = pending?.verification.status === 'verified'

  const cancel = () => {
    // Drop the half-added address so it doesn't linger on the account.
    void pending?.destroy().catch(() => undefined)
    reset()
  }

  return (
    <Box sx={settingRowSx}>
      <Stack direction="row" useFlexGap spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1.5 }}>
        <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
          <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: 'text.secondary' }}>Email</Typography>
          <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{current?.emailAddress ?? 'No email yet'}</Typography>
          <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>Where we send sign-in codes and Notifications.</Typography>
        </Box>
        {step === 'view' && (
          <Button
            variant="outlined"
            onClick={() => {
              setNotice(null)
              setStep('email')
            }}
            sx={outlinedButtonSx}
          >
            Change
          </Button>
        )}
      </Stack>

      {step === 'email' && (
        <Box component="form" onSubmit={sendCode} noValidate sx={{ mt: 2 }}>
          <TextField
            label="New email"
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(event) => setNewEmail(event.target.value)}
            fullWidth
            required
          />
          <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: 'flex-end' }}>
            <Button onClick={cancel} disabled={isSaving} sx={{ color: 'text.secondary' }}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={isSaving || !newEmail.trim()}>
              Send code
            </Button>
          </Stack>
        </Box>
      )}

      {step === 'code' && (
        <Box component="form" onSubmit={verify} noValidate sx={{ mt: 2 }}>
          <Typography sx={{ mb: 1.5, fontSize: '0.9rem' }}>
            {codeAccepted ? (
              <>
                Code accepted. Press <strong>Finish</strong> to make <strong>{pending?.emailAddress}</strong> your email.
              </>
            ) : (
              <>
                We sent a code to <strong>{pending?.emailAddress}</strong>. Enter it to finish.
              </>
            )}
          </Typography>
          {!codeAccepted && (
            <TextField
              label="Code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="one-time-code"
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              fullWidth
              required
            />
          )}
          <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: 'flex-end' }}>
            <Button onClick={cancel} disabled={isSaving} sx={{ color: 'text.secondary' }}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={isSaving || (!codeAccepted && !code.trim())}>
              {codeAccepted ? 'Finish' : 'Verify'}
            </Button>
          </Stack>
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert severity="success" sx={{ mt: 2 }}>
          {notice}
        </Alert>
      )}
    </Box>
  )
}
