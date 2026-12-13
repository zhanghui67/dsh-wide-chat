/**
 * Host half of the wide-chat bundle.
 *
 * The browser face owns the control and the stylesheet. This face contributes
 * the durable `wideChatWidth` preference: a volatile field is projected to the
 * page with the boot graph (the slider reads it), and the shared settings form
 * writes it back through the profile configuration, so the chosen width
 * survives app restarts and the desktop's per-launch random port.
 */
import z from '@deepseek-ai/schemastery'

/** Lowest percentage the control offers. */
export const WIDTH_MIN = 60
/** Highest percentage the control offers. */
export const WIDTH_MAX = 100
/** Width used until the user picks another one. */
export const WIDTH_DEFAULT = 100

/** Conversation width as a percentage of the conversation column. */
export const Config = z.object({
  wideChatWidth: z.number()
    .min(WIDTH_MIN)
    .max(WIDTH_MAX)
    .step(1)
    .default(WIDTH_DEFAULT)
    .volatile(),
})

/**
 * Register the page policy for this instance.
 *
 * The width control lives in the conversation composer dock rather than on a
 * generated settings page, so automatic page generation stays off. The policy
 * removes no configuration read or write.
 * @param ctx - Host plugin context.
 */
export function apply(ctx) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber), 'wide-chat: settings page policy')
  })
}
