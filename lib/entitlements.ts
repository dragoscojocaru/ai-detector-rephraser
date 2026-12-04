// Contul autentificat deblochează funcțiile premium.
// Reformularea reală va cere ulterior un plan plătit; până atunci ajunge sesiunea.

export function canViewAdvancedMetrics(signedIn: boolean) {
  return signedIn;
}

export function canRunRefresh(signedIn: boolean) {
  return signedIn;
}
