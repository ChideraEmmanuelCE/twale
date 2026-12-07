import type { VercelRequest, VercelResponse } from '@vercel/node'
import adminDrivers from './admin/drivers'
import adminOfferDriver from './admin/offer-driver'
import adminPayments from './admin/payments'
import adminPayouts from './admin/payouts'
import adminQuote from './admin/quote'
import adminShipments from './admin/shipments'
import adminVerification from './admin/verification'
import driverAcceptOffer from './driver/accept-offer'
import driverConfirmDelivery from './driver/confirm-delivery'
import driverOffers from './driver/offers'
import driverPayouts from './driver/payouts'
import driverProofUpload from './driver/proof-upload'
import driverSubmitVerification from './driver/submit-verification'
import driverUpdateMilestone from './driver/update-milestone'
import driverVerificationStatus from './driver/verification-status'
import driverVerificationUpload from './driver/verification-upload'
import paymentInitialize from './payments/initialize'
import paymentReceipt from './payments/receipt'
import paymentVerify from './payments/verify'
import paymentWebhook from './payments/webhook'
import shipmentProof from './shipments/proof'
import tracking from './tracking'

type Handler = (req: VercelRequest, res: VercelResponse) => unknown

const handlers: Record<string, Handler> = {
  'admin/drivers': adminDrivers,
  'admin/offer-driver': adminOfferDriver,
  'admin/payments': adminPayments,
  'admin/payouts': adminPayouts,
  'admin/quote': adminQuote,
  'admin/shipments': adminShipments,
  'admin/verification': adminVerification,
  'driver/accept-offer': driverAcceptOffer,
  'driver/confirm-delivery': driverConfirmDelivery,
  'driver/offers': driverOffers,
  'driver/payouts': driverPayouts,
  'driver/proof-upload': driverProofUpload,
  'driver/submit-verification': driverSubmitVerification,
  'driver/update-milestone': driverUpdateMilestone,
  'driver/verification-status': driverVerificationStatus,
  'driver/verification-upload': driverVerificationUpload,
  'payments/initialize': paymentInitialize,
  'payments/receipt': paymentReceipt,
  'payments/verify': paymentVerify,
  'payments/webhook': paymentWebhook,
  'shipments/proof': shipmentProof,
  tracking,
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const routeValue = req.query.route
  const route = (Array.isArray(routeValue) ? routeValue : [routeValue])
    .filter((part): part is string => typeof part === 'string')
    .join('/')
    .replace(/\\.ts$/, '')
  const selected = handlers[route]
  if (!selected) return res.status(404).json({ error: 'API route not found.' })
  return selected(req, res)
}
