import { useState } from 'react'

// Profile picture, or the first letter of the name while there is none.
// Google's image host rejects some requests that carry a referrer. The letter is
// not upper-cased: Georgian capitals are a separate alphabet most fonts lack.
const Avatar = ({ src, name }: { src: string, name: string }) => {
    const [broken, setBroken] = useState<string | null>(null)
    const showImage = src && broken !== src

    return (
        <span className="avatar" aria-hidden="true">
            {showImage
                ? <img src={src} alt="" width="48" height="48" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(src)} />
                : <b>{[...name.trim()][0]}</b>}
        </span>
    )
}

export default Avatar
