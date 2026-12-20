import { hasServiceArt, ServiceArt } from './ServiceArt'
import Image from 'next/image'
import sheet from '@/art/cases.png'

const drawings = [
  'shipping-rates',
  'shopping-cart',
  'orders-api',
  'product-search',
  'inventory',
  'job-queue',
]
export function Drawing({ slug }: { slug: string }) {
  if (hasServiceArt(slug))
    return (
      <span className="drawing">
        <ServiceArt name={slug} />
      </span>
    )
  const index = Math.max(0, drawings.indexOf(slug))
  return (
    <span className="drawing" aria-hidden>
      <Image
        src={sheet}
        alt=""
        width={300}
        style={{ left: -(index % 3) * 100 + '%', top: -Math.floor(index / 3) * 100 + '%' }}
      />
    </span>
  )
}
