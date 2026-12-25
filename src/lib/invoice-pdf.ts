import { jsPDF } from 'jspdf'
import type { Order, StoreSettings } from '@/types/store'

function pdfMoney(amount: number, currencyCode: 'INR' | 'USD'): string {
  const prefix = currencyCode === 'USD' ? '$' : 'Rs. '
  return `${prefix}${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function drawInvoicePage(doc: jsPDF, order: Order, settings: StoreSettings) {
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 15
  let y = 18

  // Store Header Banner
  doc.setFillColor(16, 27, 42)
  doc.rect(0, 0, pageWidth, 32, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(settings.storeName || 'Moto Master Car Care', margin, 14)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  const storeMeta = [settings.supportEmail, settings.storeAddress?.replace(/\s+/g, ' ')]
    .filter(Boolean)
    .join('  |  ')
  if (storeMeta) {
    doc.text(doc.splitTextToSize(storeMeta, pageWidth - margin * 2 - 40), margin, 21)
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('INVOICE', pageWidth - margin, 16, { align: 'right' })

  y = 44
  doc.setTextColor(18, 18, 18)

  // Order & Customer Meta Columns
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('Bill To / Ship To:', margin, y)
  doc.text('Order Details:', pageWidth / 2 + 10, y)

  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  const addrLines = [
    order.customerName,
    order.customerPhone ? `Phone: ${order.customerPhone}` : '',
    order.customerEmail ? `Email: ${order.customerEmail}` : '',
    [order.shippingLine1, order.shippingLine2].filter(Boolean).join(', '),
    `${order.shippingCity}, ${order.shippingState} - ${order.shippingPostalCode}`,
    order.shippingCountry,
  ].filter(Boolean)
  const wrappedAddr = doc.splitTextToSize(addrLines.join('\n'), pageWidth / 2 - margin)
  doc.text(wrappedAddr, margin, y)

  const rightX = pageWidth / 2 + 10
  const orderDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  const orderMetaLines = [
    `Order #: ${order.orderNumber}`,
    `Date: ${orderDate}`,
    `Order Status: ${order.orderStatus.replace('_', ' ').toUpperCase()}`,
    `Payment: ${order.paymentStatus.toUpperCase()}`,
    order.razorpayPaymentId ? `Payment ID: ${order.razorpayPaymentId}` : '',
    order.trackingNumber ? `Tracking ID: ${order.trackingNumber}` : '',
  ].filter(Boolean)
  doc.text(orderMetaLines, rightX, y)

  y += Math.max(wrappedAddr.length, orderMetaLines.length) * 5 + 10

  // Items Table Header
  doc.setFillColor(244, 246, 249)
  doc.rect(margin, y, pageWidth - margin * 2, 9, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text('Item', margin + 3, y + 6)
  doc.text('Qty', pageWidth - 65, y + 6, { align: 'right' })
  doc.text('Price', pageWidth - 40, y + 6, { align: 'right' })
  doc.text('Total', pageWidth - margin - 3, y + 6, { align: 'right' })
  y += 12

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  for (const item of order.items) {
    if (y > 255) {
      doc.addPage()
      y = 20
    }
    const itemTitle = `${item.brandName} ${item.productName}`
    const titleLines = doc.splitTextToSize(itemTitle, pageWidth - margin * 2 - 75)
    doc.text(titleLines, margin + 3, y)
    doc.text(String(item.quantity), pageWidth - 65, y, { align: 'right' })
    doc.text(pdfMoney(item.unitPrice, order.currencyCode), pageWidth - 40, y, { align: 'right' })
    doc.text(pdfMoney(item.lineTotal, order.currencyCode), pageWidth - margin - 3, y, {
      align: 'right',
    })
    y += Math.max(titleLines.length * 4.5, 6) + 2
    doc.setDrawColor(230, 234, 240)
    doc.line(margin, y - 1, pageWidth - margin, y - 1)
    y += 3
  }

  y += 4
  const summaryX = pageWidth - margin - 70
  doc.setFontSize(9.5)
  doc.text('Subtotal:', summaryX, y)
  doc.text(pdfMoney(order.subtotal, order.currencyCode), pageWidth - margin - 3, y, {
    align: 'right',
  })
  y += 6

  doc.text('Shipping:', summaryX, y)
  doc.text(
    order.shippingFee === 0 ? 'FREE' : pdfMoney(order.shippingFee, order.currencyCode),
    pageWidth - margin - 3,
    y,
    { align: 'right' }
  )
  y += 6

  if (order.discountAmount > 0) {
    doc.text('Discount:', summaryX, y)
    doc.text(`-${pdfMoney(order.discountAmount, order.currencyCode)}`, pageWidth - margin - 3, y, {
      align: 'right',
    })
    y += 6
  }

  doc.setDrawColor(16, 27, 42)
  doc.line(summaryX, y - 1, pageWidth - margin, y - 1)
  y += 5
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Grand Total:', summaryX, y)
  doc.text(pdfMoney(order.totalAmount, order.currencyCode), pageWidth - margin - 3, y, {
    align: 'right',
  })

  // Footer
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(110, 110, 110)
  doc.text(
    `Thank you for shopping with ${settings.storeName || 'Moto Master Car Care'}.`,
    pageWidth / 2,
    284,
    { align: 'center' }
  )
}

export function generateOrderInvoicePdfBase64(order: Order, settings: StoreSettings): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  drawInvoicePage(doc, order, settings)
  const buffer = doc.output('arraybuffer')
  return Buffer.from(buffer).toString('base64')
}

