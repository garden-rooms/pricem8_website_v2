// PostHog product analytics for the marketing site: which pages people read and whether they go on to press "Start free trial". Loaded ONLY
// after the visitor says yes on the cookie banner (see consent.ts and analytics.ts), exactly like Google Analytics and the Meta pixel, and
// stopped again if they withdraw. The app (app.pricem8.uk) loads it the same way with the same key, so one visitor stays one person from
// the first page view here, through sign-up, and into the app (the cookie is set for the parent domain, pricem8.uk).
//
// Records page views, the named events and screen recordings (only the critical data is hidden, see privateData.ts): no automatic click capture. The project key is a public
// identifier (it is in every page's source), not a secret. EU region, so the data stays in Europe.
const POSTHOG_KEY = 'phc_hLyuEboIR4nhKcMynPje3ck2ktHySGlWo0RkEt5RsKG'
const POSTHOG_API_HOST = 'https://eu.i.posthog.com'
const POSTHOG_UI_HOST = 'https://eu.posthog.com'

type PostHogLike = {
    capture: (event: string, props?: Record<string, unknown>) => void
    opt_out_capturing: () => void
    opt_in_capturing: () => void
    reset: () => void
}

import { maskText, shouldMaskInput, shouldMaskText } from './privateData'

let client: PostHogLike | null = null
let started = false
// Events that arrive while the PostHog code is still being fetched (it is loaded on demand, not with the site).
const queue: Array<(ph: PostHogLike) => void> = []

// Only on the real site: a preview address or a developer's machine would fill the numbers with test traffic.
function onRealSite(): boolean {
    return typeof window !== 'undefined' && window.location.hostname.endsWith('pricem8.uk')
}

export function loadProductAnalytics(): void {
    if (!onRealSite()) return
    // said no, then yes again without a reload: the code is already here, just switch it back on
    if (started) {
        client?.opt_in_capturing()
        return
    }
    started = true
    void import('posthog-js').then(({ default: posthog }) => {
        posthog.init(POSTHOG_KEY, {
            api_host: POSTHOG_API_HOST,
            ui_host: POSTHOG_UI_HOST,
            // a person profile only once someone is identified (in the app): anonymous visitors still count in funnels
            person_profiles: 'identified_only',
            // the site is a single-page app: a page view on every route change, not just the first load
            capture_pageview: 'history_change',
            // no automatic click and form capture
            autocapture: false,
            // Screen recordings (founder, 2026-12-08), to see how visitors use the site and its calculators. Only the CRITICAL data is hidden: what is
            // typed into the contact and quote-review forms, anything that looks like an email, phone number or postcode, and passwords. (Needs "Record user sessions" switched on in the PostHog project's settings.)
            disable_session_recording: false,
            session_recording: {
                maskAllInputs: false,
                maskInputOptions: { password: true, email: true, tel: true },
                maskTextSelector: '[data-private]',
                maskTextFn: (text: string, element?: HTMLElement) => (shouldMaskText(text, element) ? maskText(text) : text),
                maskInputFn: (text: string, element?: HTMLElement) => (shouldMaskInput(element, text) ? maskText(text) : text),
            },
            respect_dnt: true,
        })
        client = posthog as unknown as PostHogLike
        for (const job of queue.splice(0)) job(client)
    })
}

export function captureEvent(name: string, props?: Record<string, unknown>): void {
    if (!started) return
    if (client) client.capture(name, props)
    else queue.push((ph) => ph.capture(name, props))
}

// Consent withdrawn: stop capturing and forget the visitor on this device.
export function disableProductAnalytics(): void {
    queue.length = 0
    if (client) {
        client.opt_out_capturing()
        client.reset()
    }
}
