interface PlacedModal {
  modal: string
  open: boolean
  /** Whether it is drawn here. One that another host draws for now keeps its place. */
  drawn: boolean
}

/** What each slot for modals holds, bottom to top. `null` is a free one. */
export type ModalSlots = readonly (PlacedModal | null)[]

/**
 * How many free slots wait above the modals. Android moves content into a slot only once that is on the screen, and an
 * input that focuses itself before the move loses the focus.
 */
const spare = 3

const highest = (slots: ModalSlots, matches: (slot: ModalSlots[number]) => boolean = Boolean) => slots.reduce((found, slot, index) => (matches(slot) ? index : found), -1)

/** Slots are only ever added: taking one away or moving it would disturb what the others hold. */
function withSpare(slots: ModalSlots): ModalSlots {
  const missing = highest(slots) + 1 + spare - slots.length
  return missing > 0 ? [...slots, ...Array(missing).fill(null)] : slots
}

export const emptySlots = withSpare([])

export const slotOf = (slots: ModalSlots, modal: string) => slots.findIndex(slot => slot?.modal === modal)

/** The slot of the newest open modal drawn here, or -1. A closing one above it does not count. */
export const topSlot = (slots: ModalSlots) => highest(slots, slot => slot?.open === true && slot.drawn)

export function releaseSlot(slots: ModalSlots, modal: string): ModalSlots {
  return slots.map(slot => (slot?.modal === modal ? null : slot))
}

/** Records that a modal opened or started closing, or is drawn elsewhere. An opening one goes above all others; if it already is, it stays put. */
export function placeModal(slots: ModalSlots, modal: string, open: boolean, drawn: boolean): ModalSlots {
  const current = slotOf(slots, modal)
  const stays = current !== -1 && (!open || slots[current]?.open || current === highest(slots))
  const target = stays ? current : highest(slots) + 1
  return withSpare(releaseSlot(slots, modal).map((slot, index) => (index === target ? { modal, open, drawn } : slot)))
}
