window.__ModuleLoader__.load({
  id: '@local/wide-chat',
  factory(require) {
    const React = require('react')

    /* The chosen width is the Host entry's volatile `wideChatWidth` field: the
       Host projects it into this page with the boot graph, and the shared
       settings form writes it back into the profile, so it survives app
       restarts and the desktop's per-launch random port. The control itself
       lives on the bundle's Plugins page, not in the conversation. */
    const NS = 'wideChat'
    const FIELD = 'wideChatWidth'
    const BUNDLE = '@local/wide-chat'
    const MIN = 60
    const MAX = 100
    const DEFAULT = 100

    /* The transcript column, the composer card, and the dock cards all derive
       their width from --dsh-chat-content-width on the Conversation body.
       Percentage keeps every derived calc relative to the same container, so
       the column follows the chosen share of the column minus its gutters. */
    const widthCss = (width) => `[data-conversation-content]{--dsh-chat-content-width:${width}% !important}`

    const SETTINGS_CSS = `
.wide-chat-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 0;
}
.wide-chat-field label {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
}
.wide-chat-control {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.wide-chat-range {
  flex: 1;
  min-width: 120px;
  max-width: 360px;
  height: 18px;
  margin: 0;
  accent-color: var(--dsw-alias-state-business-primary);
  cursor: pointer;
}
.wide-chat-number {
  box-sizing: border-box;
  width: 64px;
  height: 30px;
  padding: 6px 8px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-3);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  text-align: right;
  appearance: textfield;
}
.wide-chat-number::-webkit-outer-spin-button,
.wide-chat-number::-webkit-inner-spin-button { appearance: none; margin: 0; }
.wide-chat-number:focus-visible {
  border-color: var(--dsw-alias-state-business-primary);
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 1px;
}
.wide-chat-unit { color: var(--dsw-alias-label-tertiary); font-size: 13px; }
.wide-chat-hint {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 1.5;
}
.wide-chat-status {
  margin: 0;
  min-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.wide-chat-status[data-tone='saved'] { color: var(--dsw-alias-state-success-primary); }
.wide-chat-status[data-tone='failed'] { color: var(--dsw-alias-state-error-primary); }
@media (pointer: coarse) {
  .wide-chat-number { font-size: 16px; }
}
@media (max-width: 520px) {
  .wide-chat-control { flex-wrap: wrap; }
  .wide-chat-range { flex-basis: 100%; max-width: none; }
}
`

    const en = {
      label: 'Conversation width',
      hint: '60%–100%, default 100%. Changes save immediately and apply to every session.',
      slider: 'Conversation width percentage',
      number: 'Conversation width percentage',
      saved: 'Saved.',
      saving: 'Saving…',
      failed: 'Could not save; restored the stored value.',
    }

    const zh = {
      label: '对话宽度',
      hint: '60%–100%，默认 100%。改动立即保存，并对所有会话生效。',
      slider: '对话宽度百分比',
      number: '对话宽度百分比',
      saved: '已保存。',
      saving: '保存中…',
      failed: '保存失败，已恢复为已保存的值。',
    }

    /** Round and clamp any accepted input into the supported integer range. */
    function clampWidth(value) {
      const number = typeof value === 'number' ? value : Number.parseFloat(String(value))
      if (!Number.isFinite(number)) return undefined
      return Math.min(MAX, Math.max(MIN, Math.round(number)))
    }

    /** The smallest observable the slot hook compartment accepts. */
    function createValueStore(initial) {
      let current = initial
      const listeners = new Set()
      return {
        getSnapshot: () => current,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set: (next) => {
          if (next === current) return
          current = next
          for (const listener of listeners) listener()
        },
      }
    }

    /** Locate the settings namespace this plugin's entry registered. */
    function findNamespace(configForms) {
      const view = configForms.describe().getSnapshot().view
      if (view === undefined) return undefined
      for (const namespace of view.namespaces) {
        const value = namespace.value
        if (value === null || typeof value !== 'object') continue
        if (Object.hasOwn(value, FIELD)) return namespace.ns
      }
      return undefined
    }

    function WideChatSettings(props) {
      const { t } = props
      const accepted = props.useWidth((value) => value)
      const [draft, setDraft] = React.useState(accepted)
      const [text, setText] = React.useState(String(accepted))
      const [status, setStatus] = React.useState('idle')
      const draftRef = React.useRef(accepted)
      const id = React.useId()

      // A Host-accepted change (our write or another page's) is the new truth.
      React.useEffect(() => {
        draftRef.current = accepted
        setDraft(accepted)
        setText(String(accepted))
      }, [accepted])

      React.useEffect(() => {
        if (status !== 'saved') return undefined
        const timer = setTimeout(() => {
          setStatus((current) => (current === 'saved' ? 'idle' : current))
        }, 2000)
        return () => clearTimeout(timer)
      }, [status])

      const applyDraft = (next) => {
        draftRef.current = next
        setDraft(next)
        setText(String(next))
      }

      const commitDraft = () => {
        const next = draftRef.current
        props.preview(next)
        setStatus('saving')
        void props.commit(next).then((saved) => { setStatus(saved ? 'saved' : 'failed') })
      }

      const onSlide = (event) => {
        const next = clampWidth(event.target.value)
        if (next === undefined) return
        if (status !== 'saving') setStatus('idle')
        applyDraft(next)
        props.preview(next)
      }

      const onNumberChange = (event) => {
        if (status !== 'saving') setStatus('idle')
        setText(event.target.value)
      }

      const commitText = () => {
        const next = clampWidth(text)
        if (next === undefined) {
          setText(String(draftRef.current))
          return
        }
        applyDraft(next)
        commitDraft()
      }

      const onNumberKeyDown = (event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          commitText()
        } else if (event.key === 'Escape') {
          event.preventDefault()
          setText(String(draftRef.current))
        }
      }

      const statusText = status === 'saved' ? t('saved')
        : status === 'saving' ? t('saving')
          : status === 'failed' ? t('failed') : ''

      return React.createElement('div', { className: 'wide-chat-field' },
      React.createElement('label', { htmlFor: id }, t('label')),
      React.createElement('div', { className: 'wide-chat-control' },
        React.createElement('input', {
          type: 'range',
          className: 'wide-chat-range',
          min: MIN,
          max: MAX,
          step: 1,
          value: draft,
          'aria-label': t('slider'),
          'aria-valuetext': `${draft}%`,
          onChange: onSlide,
          onPointerUp: commitDraft,
          onKeyUp: commitDraft,
          onBlur: commitDraft,
        }),
        React.createElement('input', {
          id,
          type: 'number',
          className: 'wide-chat-number',
          min: MIN,
          max: MAX,
          step: 1,
          value: text,
          inputMode: 'numeric',
          autoComplete: 'off',
          'aria-label': t('number'),
          onChange: onNumberChange,
          onBlur: commitText,
          onKeyDown: onNumberKeyDown,
        }),
        React.createElement('span', { className: 'wide-chat-unit', 'aria-hidden': 'true' }, '%'),
      ),
      React.createElement('p', { className: 'wide-chat-hint' }, t('hint')),
      React.createElement('p', {
        className: 'wide-chat-status',
        role: 'status',
        'aria-live': 'polite',
        'data-tone': status,
      }, statusText))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx, config) {
        const widthRef = config === undefined ? undefined : config[FIELD]
        let persisted = clampWidth(widthRef === undefined ? undefined : widthRef.get())
        if (persisted === undefined) persisted = DEFAULT

        const store = createValueStore(persisted)
        const widthStyle = document.createElement('style')
        widthStyle.dataset.wideChat = ''
        const paint = (width) => { widthStyle.textContent = widthCss(width) }
        paint(persisted)

        const settingsStyle = document.createElement('style')
        settingsStyle.dataset.wideChatSettings = ''
        settingsStyle.textContent = SETTINGS_CSS

        ctx.effect(() => {
          document.head.append(widthStyle, settingsStyle)
          return () => {
            widthStyle.remove()
            settingsStyle.remove()
          }
        }, 'wide-chat: stylesheet')

        // The Host re-sends the field whenever the accepted value changes.
        ctx.effect(() => {
          if (widthRef === undefined) return
          return widthRef.subscribe(() => {
            const next = clampWidth(widthRef.get())
            if (next === undefined) return
            persisted = next
            store.set(next)
            paint(next)
          })
        }, 'wide-chat: synced width')

        let form
        const resolveForm = async (configForms) => {
          if (form !== undefined) return form
          let namespace = findNamespace(configForms)
          if (namespace === undefined) {
            await configForms.describe().ensure().catch(() => {})
            namespace = findNamespace(configForms)
          }
          if (namespace === undefined) return undefined
          form = configForms.get(namespace)
          return form
        }

        let generation = 0
        const commit = async (value) => {
          const next = clampWidth(value)
          if (next === undefined) return false
          const configForms = ctx.get('configForms')
          if (configForms === undefined) return false
          const current = ++generation
          if (next === persisted) {
            store.set(next)
            paint(next)
            return true
          }
          // Show the choice at once; a refusal restores the accepted value below.
          store.set(next)
          paint(next)
          const target = await resolveForm(configForms)
          if (current !== generation) return true
          if (target === undefined) {
            store.set(persisted)
            paint(persisted)
            return false
          }
          try {
            const saved = await target.set(FIELD, next)
            if (current !== generation) return true
            if (saved) {
              persisted = next
              return true
            }
          } catch (error) {
            console.warn('[wide-chat] could not save the conversation width', error)
          }
          store.set(persisted)
          paint(persisted)
          return false
        }

        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'wide-chat: dictionaries')
        ctx.inject(['configForms'], (child) => {
          child.slots.inject('plugins.bundle.config', () => child.slots.register({
            name: 'plugins.bundle.config',
            key: BUNDLE,
            locale: NS,
            inject: () => ({
              hooks: { width: store },
              preview: (value) => {
                const next = clampWidth(value)
                if (next !== undefined) paint(next)
              },
              commit,
            }),
          }, WideChatSettings))
        })
      },
    }
  },
})
