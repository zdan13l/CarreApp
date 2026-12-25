import { type ReactNode } from 'react'
import { useImagesReady } from '../lib/imageReady'

// Draws what it wraps once its pictures have arrived, keeping its room meanwhile, so the stamping animation shows the whole seal.
export default function WhenPicturesReady({ urls, height, children }: { urls: string[]; height: number; children: ReactNode }) {
  return useImagesReady(urls) ? <>{children}</> : <span className="seal-wait" style={{ height }} aria-hidden="true" />
}
