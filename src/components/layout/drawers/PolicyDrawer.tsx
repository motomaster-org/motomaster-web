'use client'

import Link from 'next/link'
import { Icon } from '../../Icons'
import { useStore } from '../../StoreContext'
import { DARK_BTN } from '../layoutStyles'

export type PolicyDrawerKind = 'about' | 'shipping' | 'privacy' | 'terms'

export function PolicyDrawer({ kind }: { kind: PolicyDrawerKind }) {
  const { settings, setPanel, money } = useStore()

  if (kind === 'about') {
    return (
      <div className="space-y-4 px-5 py-6 leading-relaxed text-neutral-700 sm:px-7">
        <p className="font-display text-xl font-bold text-ink">{settings.heroTitle}</p>
        <p>{settings.aboutText}</p>
        <Link href="/shop" onClick={() => setPanel(null)} className={DARK_BTN}>
          Explore the catalog
        </Link>
      </div>
    )
  }

  if (kind === 'shipping') {
    return (
      <div className="space-y-4 px-5 py-6 leading-relaxed text-neutral-700 sm:px-7">
        <Icon name="box" size={28} />
        <p>
          When a customer purchases weighted items, shipping charges are calculated per kilogram.
          If the customer purchases only non-weighted items, they qualify for free shipping on
          orders of <strong>{money(settings.nonWeightFreeShippingThreshold)}</strong> or more.
          Otherwise, a <strong>{money(settings.nonWeightFixedCharge)}</strong> shipping fee
          applies.
        </p>
        <p>
          If the customer purchases both weighted and non-weighted items, only the weight-based
          shipping charges will apply.
        </p>
        <p>
          Orders are dispatched within 24–48 business hours with tracking updates sent via
          email. Both registered customers and guest shoppers can track orders anytime.
        </p>
        <button type="button" onClick={() => setPanel('track')} className={DARK_BTN}>
          Track an order
        </button>
      </div>
    )
  }

  if (kind === 'privacy') {
    return (
      <div className="space-y-4 px-5 py-6 text-sm leading-relaxed text-neutral-700 sm:px-7">
        <p className="font-display text-lg font-bold text-ink">
          How {settings.storeName} Handles Your Data
        </p>
        <p>
          We collect only the contact, shipping, and order details required to process your
          purchase, verify payments, and send dispatch notifications via email.
        </p>
        <p>
          <strong>Guest Checkout:</strong> You can complete orders without creating an
          account. Guest contact information is used solely for order fulfillment and order
          tracking.
        </p>
        <p>
          <strong>Payments &amp; Security:</strong> All card, UPI, and netbanking payments
          are processed directly by our payment gateway over encrypted connections. We never store raw
          card or UPI credentials on our servers.
        </p>
        <p>
          <strong>Newsletter &amp; Contact:</strong> Email addresses subscribed to our
          mailing list are never sold or shared with third-party advertisers. For data
          requests, contact{' '}
          {settings.supportEmail ? (
            <a href={`mailto:${settings.supportEmail}`} className="font-semibold text-brand underline">
              {settings.supportEmail}
            </a>
          ) : (
            'our support team'
          )}
          .
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4 px-5 py-6 text-sm leading-relaxed text-neutral-700 sm:px-7">
      <p className="font-display text-lg font-bold text-ink">Terms &amp; Conditions</p>
      <p>
        All products listed on {settings.storeName} are subject to stock availability.
        Prices are displayed in {settings.currencyCode} ({settings.currencySymbol}) and
        shipping charges are calculated automatically at checkout.
      </p>
      <p>
        <strong>Orders &amp; Cancellations:</strong> Orders are confirmed once payment
        verification succeeds. If you need to modify or cancel an unshipped order,
        contact support immediately with your order number.
      </p>
      <p>
        <strong>Returns &amp; Damaged Goods:</strong> Sealed, unopened bottles may be
        returned within 7 days of delivery. Report transit damage within 48 hours of
        receiving your parcel with photos.
      </p>
    </div>
  )
}

