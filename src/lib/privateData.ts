// What the website's screen recordings must never show (see productAnalytics.ts). Recordings show what visitors type into the calculators and
// where they get stuck, so only the CRITICAL data is hidden: anything that looks like an email address, a phone number or a UK postcode, passwords,
// and any form part marked data-private (the contact form and the quote-review upload, which hold a visitor's name, details and message).
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/
const UK_POSTCODE = /\b[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}\b/i
const PHONE = /(?:\+?\d[\s\-.()]*){7,}/

export function looksPrivate(text: string): boolean {
    return EMAIL.test(text) || UK_POSTCODE.test(text) || (PHONE.test(text) && text.replace(/\D/g, '').length >= 9 && !/[£%]/.test(text))
}

// Same length and shape, nothing readable.
export function maskText(text: string): string {
    return text.replace(/[^\s]/g, '•')
}

interface ElementLike {
    getAttribute(name: string): string | null
    closest?(selector: string): unknown
    type?: string
}

const inPrivateArea = (el: ElementLike | null | undefined) => Boolean(el?.closest?.('[data-private]'))
const PRIVATE_INPUT_TYPES = new Set(['password', 'email', 'tel'])
const PRIVATE_AUTOCOMPLETE = /^(name|given-name|family-name|additional-name|email|tel|street-address|address-line\d|postal-code|one-time-code|cc-)/

export function shouldMaskInput(element: ElementLike | null | undefined, value: string): boolean {
    if (!element) return true
    if (inPrivateArea(element)) return true
    if (element.type && PRIVATE_INPUT_TYPES.has(element.type)) return true
    if (PRIVATE_AUTOCOMPLETE.test(element.getAttribute('autocomplete') ?? '')) return true
    return looksPrivate(value)
}

export function shouldMaskText(text: string, element: ElementLike | null | undefined): boolean {
    return inPrivateArea(element) || looksPrivate(text)
}
