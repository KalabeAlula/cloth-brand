import { NavigationShell } from '@/components/layout/NavigationShell'

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <NavigationShell>{children}</NavigationShell>
}
