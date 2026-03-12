"use client"

import { usePathname } from "next/navigation"
import { AnnouncementBanner } from "@/components/announcement-banner"

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAdmin = pathname?.startsWith("/admin")

  // Admin pages render their own Navigation and Footer
  if (isAdmin) {
    return <>{children}</>
  }

  return (
    <div id="main-content">
      <AnnouncementBanner />
      {children}
    </div>
  )
}
