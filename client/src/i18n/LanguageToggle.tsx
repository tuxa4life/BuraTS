import { LANGUAGES } from './translations'
import { useLanguage } from './useLanguage'

// Segmented EN / ქარ control that behaves as a single switch: the active
// language is filled in, and pressing anywhere on it flips to the other one.
const LanguageToggle = () => {
    const { lang, setLang } = useLanguage()
    const next = LANGUAGES.find((l) => l.code !== lang) ?? LANGUAGES[0]!

    return (
        <button type="button" className="lang-toggle" onClick={() => setLang(next.code)} aria-label={`Switch language to ${next.label}`}>
            {LANGUAGES.map(({ code, label }) => (
                <span key={code} data-active={lang === code || undefined}>{label}</span>
            ))}
        </button>
    )
}

export default LanguageToggle
