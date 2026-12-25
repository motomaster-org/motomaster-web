import { jsPDF } from 'jspdf'
import type { Order, StoreSettings } from '@/types/store'
import { drawInvoicePage } from '@/lib/invoice-pdf'

function drawHorizontalShippingLabel(
  doc: jsPDF,
  order: Order,
  settings: StoreSettings,
  x: number,
  y: number,
  w: number,
  h: number
) {
  // Outer Label Border
  doc.setDrawColor(16, 27, 42)
  doc.setLineWidth(0.4)
  doc.rect(x, y, w, h)

  // Top Header Strip (9mm tall)
  const headerH = 9
  doc.setFillColor(16, 27, 42)
  doc.rect(x, y, w, headerH, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.text(settings.storeName || 'Moto Master Car Care', x + 3, y + 6)

  doc.setFontSize(8.5)
  doc.text(
    `ORDER # ${order.orderNumber}   |   ${order.paymentStatus === 'paid' ? 'PREPAID' : 'PAYMENT PENDING'}`,
    x + w - 3,
    y + 6,
    { align: 'right' }
  )

  const bodyY = y + headerH
  const bodyH = h - headerH
  const col1W = 54
  const col2W = 80
  const col3X = x + col1W + col2W
  const col3W = w - col1W - col2W

  // Vertical dividers between the 3 horizontal columns
  doc.setDrawColor(205, 210, 218)
  doc.setLineWidth(0.3)
  doc.line(x + col1W, bodyY, x + col1W, y + h)
  doc.line(col3X, bodyY, col3X, y + h)

  doc.setTextColor(18, 18, 18)

  // Column 1: FROM + Meta
  let c1Y = bodyY + 4.5
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.text('FROM:', x + 2.5, c1Y)
  c1Y += 3.3
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  const fromText = [
    settings.storeName || 'Moto Master Car Care',
    settings.storeAddress?.replace(/\s+/g, ' ') || '',
    settings.supportEmail || '',
  ]
    .filter(Boolean)
    .join('\n')
  const fromLines = doc.splitTextToSize(fromText, col1W - 5).slice(0, 4)
  doc.text(fromLines, x + 2.5, c1Y)

  const weightText =
    order.totalShippingWeightGrams > 0
      ? `${(order.totalShippingWeightGrams / 1000).toFixed(2)} kg`
      : 'Standard'
  let metaY = y + h - 10
  doc.setFontSize(7)
  doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, x + 2.5, metaY)
  metaY += 3.5
  doc.text(`Weight: ${weightText}`, x + 2.5, metaY)
  if (order.trackingNumber) {
    metaY += 3.5
    doc.setFont('helvetica', 'bold')
    doc.text(
      doc.splitTextToSize(`Track: ${order.trackingNumber}`, col1W - 5).slice(0, 1),
      x + 2.5,
      metaY
    )
  }

  // Column 2: SHIP TO
  let c2Y = bodyY + 4.5
  const c2X = x + col1W + 3
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.text('SHIP TO:', c2X, c2Y)
  c2Y += 4.2
  doc.setFontSize(10)
  doc.text(doc.splitTextToSize(order.customerName, col2W - 6).slice(0, 1), c2X, c2Y)
  c2Y += 4.2
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  const shipLines = doc
    .splitTextToSize(
      [
        order.shippingLine1,
        order.shippingLine2 || '',
        `${order.shippingCity}, ${order.shippingState}`,
      ]
        .filter(Boolean)
        .join(', '),
      col2W - 6
    )
    .slice(0, 3)
  doc.text(shipLines, c2X, c2Y)
  c2Y += shipLines.length * 3.6 + 1.5

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text(`PIN: ${order.shippingPostalCode} (${order.shippingCountry})`, c2X, c2Y)
  c2Y += 3.8
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(`Phone: ${order.customerPhone}`, c2X, c2Y)

  // Column 3: ITEMS
  let c3Y = bodyY + 4.5
  const c3X = col3X + 2.5
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.text(`ITEMS (${order.items.length}):`, c3X, c3Y)
  c3Y += 3.6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  for (const item of order.items.slice(0, 4)) {
    const itemLine = doc
      .splitTextToSize(`${item.quantity}x ${item.brandName} ${item.productName}`, col3W - 5)
      .slice(0, 2)
    if (c3Y + itemLine.length * 3.2 > y + h - 3) break
    doc.text(itemLine, c3X, c3Y)
    c3Y += itemLine.length * 3.2 + 1
  }
  if (order.items.length > 4) {
    doc.text(`+ ${order.items.length - 4} more item(s)`, c3X, y + h - 3)
  }
}

export function downloadOrderInvoicesPdf(orders: Order[], settings: StoreSettings) {
  if (orders.length === 0) return
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  orders.forEach((order, idx) => {
    if (idx > 0) doc.addPage()
    drawInvoicePage(doc, order, settings)
  })
  const filename =
    orders.length === 1
      ? `Invoice-${orders[0].orderNumber}.pdf`
      : `Invoices-${orders.length}-Orders.pdf`
  doc.save(filename)
}

export function downloadShippingLabelsPdf(orders: Order[], settings: StoreSettings) {
  if (orders.length === 0) return
  // A4 portrait (210 x 297 mm) with 5 horizontal shipping labels per page
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const marginX = 10
  const marginY = 8
  const gapY = 4
  const labelW = 190
  const labelH = 53
  const labelsPerPage = 5

  orders.forEach((order, idx) => {
    const slot = idx % labelsPerPage
    if (idx > 0 && slot === 0) {
      doc.addPage()
    }
    const y = marginY + slot * (labelH + gapY)
    drawHorizontalShippingLabel(doc, order, settings, marginX, y, labelW, labelH)
  })

  const filename =
    orders.length === 1
      ? `Shipping-Label-${orders[0].orderNumber}.pdf`
      : `Shipping-Labels-${orders.length}-Orders.pdf`
  doc.save(filename)
}

