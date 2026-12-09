// Redirección al checkout de Mercado Pago (Checkout Pro).
// Aislada en su propio módulo para poder probar el flujo de pago sin navegar en jsdom.
export function navegarACheckout(url) {
  window.location.assign(url)
}
