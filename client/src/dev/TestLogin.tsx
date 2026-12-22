import { useState } from 'react'
import { nextTestName, testUserURL } from './testUsers'

const TestLogin = ({ from }: { from: string }) => {
    const [name, setName] = useState('')

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        window.location.assign(testUserURL(from, name.trim() || nextTestName([])))
    }

    return (
        <form className="test-login" onSubmit={handleSubmit}>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Test user name" aria-label="Test user name" maxLength={24} autoComplete="off" />
            <button type="submit" className="button button-dev">Sign in as test user</button>
        </form>
    )
}

export default TestLogin
