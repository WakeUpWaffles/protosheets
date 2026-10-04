// Named sources for computed trackers; `get` receives the parser's rendered object.
export const TRACKER_SOURCES = {
    armorsAc: { label: 'Armor AC', get: rendered => rendered.armorsAcVal },
    armorsAp: { label: 'Armor AP (max)', get: rendered => rendered.armorsApVal }
}
