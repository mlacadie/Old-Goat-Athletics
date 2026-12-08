/** One setting in a list on the Profile (Email, Password, Google), with a line between each. */
export const settingRowSx = {
  py: 2,
  '&:not(:last-of-type)': { borderBottom: '1px solid', borderColor: 'divider' },
  '&:first-of-type': { pt: 0 },
  '&:last-of-type': { pb: 0 },
} as const

/** An outlined button on the Profile, drawn with a thicker border like the rest of the site's buttons. */
export const outlinedButtonSx = { borderWidth: 2, '&:hover': { borderWidth: 2 } } as const
