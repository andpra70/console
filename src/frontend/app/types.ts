import type { Tab } from '../../shared/model'

export interface WorkbenchHeaderProps {
  tab: Tab
  selectTab: (tab: Tab) => void
  onLogout: () => void
}
