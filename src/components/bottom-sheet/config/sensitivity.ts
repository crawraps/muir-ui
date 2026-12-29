/** How far a pull on the content goes down before it drags the sheet. */
export const PULL = 4
/** How far a touch may go sideways before it is no pull, but meant for something in the content that scrolls that way. */
export const SIDEWAYS = 8

/** A release this far from where it started, in dp, and this fast, in dp per second, is a flick. */
export const FLICK_DISTANCE = 10
export const FLICK_VELOCITY = 125
/** A touch that rests this long before it lifts, in milliseconds, is not. */
export const STILL = 100

/** How much of a pull past the ends the sheet follows. */
export const STRETCH = 0.15

/** How much of its height the sheet slides down while a back gesture previews it closing. */
export const BACK_PREVIEW_SHARE = 0.2
/** How long a sheet waits there, in milliseconds, for the back gesture to close it before it returns. */
export const BACK_WAIT = 100

/** The space kept between the focused input and the keyboard. */
export const INPUT_MARGIN = 16
