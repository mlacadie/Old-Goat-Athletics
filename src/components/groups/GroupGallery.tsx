'use client'

import { useState } from 'react'
import { Box, Button, Tooltip, Typography } from '@mui/material'
import { colors } from '../../theme'
import type { GroupPhoto } from '../../types/group'
import ManagePhotosDialog, { ADD_PHOTOS_HINT } from './ManagePhotosDialog'
import PhotoViewer from './PhotoViewer'
import { withGroupImage } from './groupImagePhoto'
import { panelButtonSx } from './styles'

/** How many photos the button previews, overlapping. */
const PREVIEWED = 3

/** The first few photos, small and overlapping, at the start of the Photos button. */
function PhotoStack({ photos }: { photos: GroupPhoto[] }) {
  return (
    <Box aria-hidden="true" sx={{ display: 'flex', pr: 1.25 }}>
      {photos.slice(0, PREVIEWED).map((photo) => (
        <Box
          key={photo.id}
          component="img"
          src={photo.url}
          alt=""
          sx={{
            display: 'block',
            width: 36,
            height: 36,
            mr: -1.25,
            objectFit: 'cover',
            border: '2px solid #fff',
            borderRadius: '6px',
            bgcolor: '#eef1f5',
          }}
        />
      ))}
    </Box>
  )
}

/**
 * The Group gallery, under the Group links: a **Photos** button showing the first few photos (the
 * Group image first, when there is one) and how many there are. For most viewers it opens them large.
 * For the Owner and Site Admins it opens Manage photos instead. With nothing to show it says Add
 * photos; the Group page shows it then only to the Owner.
 */
export default function GroupGallery({
  groupId,
  groupName,
  groupImage,
  photos,
  canArrange,
  canRemove,
}: {
  groupId: string
  groupName: string
  /** The Group image from the hero, shown first. It doesn't count toward MAX_GROUP_PHOTOS. */
  groupImage?: string
  photos: GroupPhoto[]
  /** The viewer is the Owner, so can add and reorder photos. */
  canArrange: boolean
  /** The viewer is the Owner or a Site Admin. */
  canRemove: boolean
}) {
  const [managing, setManaging] = useState(false)
  const [viewer, setViewer] = useState({ open: false, index: 0 })
  const shown = withGroupImage(groupImage, photos)

  const label =
    shown.length === 0 ? 'Add photos' : canRemove ? 'Manage photos' : `${shown.length} photo${shown.length === 1 ? '' : 's'}`

  return (
    <Box component="section" aria-labelledby="photos-heading" sx={{ minWidth: 0 }}>
      <Typography id="photos-heading" component="h2" sx={{ m: 0, mb: 1, color: 'text.secondary', fontSize: '0.9rem', fontWeight: 400 }}>
        Photos
      </Typography>
      <Tooltip title={shown.length === 0 ? ADD_PHOTOS_HINT : ''} describeChild>
        <Button
          variant="outlined"
          onClick={() => (canRemove ? setManaging(true) : setViewer({ open: true, index: 0 }))}
          sx={{
            ...panelButtonSx,
            py: 0.5,
            pl: shown.length > 0 ? 0.75 : 2,
            pr: 2,
            color: colors.navy,
            borderColor: 'rgba(0,20,42,0.16)',
            '&:hover': { borderColor: colors.navy, bgcolor: 'rgba(0,50,100,0.04)' },
          }}
        >
          {shown.length > 0 && <PhotoStack photos={shown} />}
          {label}
        </Button>
      </Tooltip>

      {canRemove ? (
        <ManagePhotosDialog
          groupId={groupId}
          groupName={groupName}
          groupImage={groupImage}
          photos={photos}
          canArrange={canArrange}
          open={managing}
          onClose={() => setManaging(false)}
        />
      ) : (
        <PhotoViewer
          photos={shown}
          groupName={groupName}
          index={viewer.index}
          open={viewer.open}
          onMove={(index) => setViewer({ open: true, index })}
          onClose={() => setViewer({ ...viewer, open: false })}
        />
      )}
    </Box>
  )
}
