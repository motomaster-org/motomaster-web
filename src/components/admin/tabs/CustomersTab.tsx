'use client'

import Link from 'next/link'
import type {
  HeroBannerSlide,
  OrderStatus,
  PaymentStatus,
  WeightPricingMode,
  WeightUnit,
} from '@/types/store'
import { formatMoney } from '@/lib/format'
import { calculateWeightChargeForGrams } from '@/lib/shipping'
import { Icon } from '../../Icons'
import { Photo } from '../../ProductVisuals'
import { DARK_BTN } from '../../SiteHeaderFooter'
import { emptyProductForm, ImageDropzone, ORDER_STATUS_STYLE, toProductForm } from '../helpers'
import { useAdminTab } from '../AdminTabContext'

export function CustomersTab() {
  const {
    money,
    registeredCustomers,
  } = useAdminTab()


  return (
<div className="space-y-6">
              <section className="border border-slate-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h2 className="font-display text-xl font-bold">
                      Registered Customers ({registeredCustomers.length})
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Customer accounts registered on the storefront with order history and total spend.
                    </p>
                  </div>
                </div>

                {registeredCustomers.length === 0 ? (
                  <p className="border border-dashed border-slate-200 bg-[#f8fafc] p-8 text-center text-sm text-neutral-600">
                    No registered customers yet.
                  </p>
                ) : (
                  <>
                    {/* Mobile Customers List */}
                    <div className="grid gap-3 md:hidden">
                      {registeredCustomers.map((u) => (
                        <div
                          key={u.id}
                          className="flex flex-col gap-2 border border-slate-200 bg-[#f8fafc] p-3.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-ink">{u.name}</p>
                            <p className="truncate text-neutral-500">{u.email}</p>
                          </div>
                          <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] text-neutral-600">
                            <span>
                              Orders: <strong>{u.orderCount}</strong>
                            </span>
                            <span>
                              Spent: <strong className="text-ink">{money(u.totalSpent)}</strong>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Customers Table */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="border-b border-slate-200 bg-[#f8fafc] text-[11px] uppercase">
                          <tr>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Phone</th>
                            <th className="px-4 py-3">Orders</th>
                            <th className="px-4 py-3">Total Spent</th>
                            <th className="px-4 py-3">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {registeredCustomers.map((u) => (
                            <tr key={u.id} className="hover:bg-[#f8fafc]">
                              <td className="px-4 py-3">
                                <p className="font-bold text-ink">{u.name}</p>
                                <p className="text-xs text-neutral-500">{u.email}</p>
                              </td>
                              <td className="px-4 py-3 text-xs text-neutral-600">
                                {u.phone || '—'}
                              </td>
                              <td className="px-4 py-3 font-semibold">{u.orderCount}</td>
                              <td className="px-4 py-3 font-bold text-ink">
                                {money(u.totalSpent)}
                              </td>
                              <td className="px-4 py-3 text-xs text-neutral-500">
                                {new Date(u.createdAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </section>
            </div>
  )
}
