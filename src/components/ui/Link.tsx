'use client'

import NextLink from 'next/link'
import { useState, type ComponentProps } from 'react'

/**
 * Loads the next page early only once someone shows interest in it. Next's own link does so for every link
 * on screen, which with the sidebar meant up to 50 extra page renders for each page opened.
 */
export default function Link({ onPointerEnter, onFocus, onTouchStart, ...props }: ComponentProps<typeof NextLink>) {
  const [wanted, setWanted] = useState(false)
  return (
    <NextLink
      {...props}
      prefetch={wanted ? null : false}
      onPointerEnter={(event) => {
        setWanted(true)
        onPointerEnter?.(event)
      }}
      onFocus={(event) => {
        setWanted(true)
        onFocus?.(event)
      }}
      onTouchStart={(event) => {
        setWanted(true)
        onTouchStart?.(event)
      }}
    />
  )
}
