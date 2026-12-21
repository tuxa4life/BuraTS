import { useEffect, useRef } from 'react'
import { useLanguage } from '../../i18n/useLanguage'
import { CloseIcon } from './Icons'

// A modal panel on the native <dialog>, which brings focus trapping, Escape and
// the top layer with it. Slides up from the bottom edge on phones.
const Sheet = ({ title, onClose, children }: { title: string, onClose: () => void, children: React.ReactNode }) => {
    const { t } = useLanguage()
    const ref = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        const dialog = ref.current
        dialog?.showModal()
        return () => dialog?.close()
    }, [])

    return (
        <dialog
            ref={ref}
            className="sheet"
            aria-label={title}
            onCancel={(e) => {
                e.preventDefault()
                onClose()
            }}
            // The backdrop belongs to the dialog element itself; the content has its own box.
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="sheet-body">
                <header className="sheet-header">
                    <h2>{title}</h2>
                    <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}><CloseIcon /></button>
                </header>
                {children}
            </div>
        </dialog>
    )
}

export default Sheet
