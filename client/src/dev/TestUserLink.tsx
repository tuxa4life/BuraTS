import { nextTestName, testUserURL } from './testUsers'

// A real link, so Ctrl or Cmd click fills the table without leaving this tab.
const TestUserLink = ({ path, taken }: { path: string, taken: string[] }) => (
    <a className="button button-dev" href={testUserURL(path, nextTestName(taken))} target="_blank" rel="noopener">
        Add test user in new tab
    </a>
)

export default TestUserLink
