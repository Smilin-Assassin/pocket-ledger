/**
 * The page behind the glass: a fine line grid made of a real element.
 * The glass bends a picture of the page, and that picture sees real elements and their backgrounds,
 * but not ::before or ::after. That is why the old background left the glass looking flat and grey.
 */
export function Backdrop() {
  return <div aria-hidden className="pl-backdrop" />
}
