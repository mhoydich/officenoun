// Enable only after a live PointCast settlement has been independently verified.
const paymentsReleased = false;

export function paidCheckoutAvailable() {
  return paymentsReleased && globalThis.location?.origin === 'https://officenoun.xyz';
}
