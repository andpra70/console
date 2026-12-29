
export interface ConsoleLoginProps {
  state: 'loading' | 'anonymous' | 'denied' | 'unverified' | 'unavailable'
  onLogout: () => void
}
