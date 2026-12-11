'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'

export function DashboardNav() {
  const t = useTranslations('dashboard')
  const pathname = usePathname()
  const locale = pathname.split('/')[1] || 'es'

  const links = [
    { href: `/${locale}/dashboard`, label: t('title'), active: pathname === `/${locale}/dashboard` },
    {
      href: `/${locale}/dashboard/transactions`,
      label: t('transactions'),
      active: pathname === `/${locale}/dashboard/transactions`,
    },
    {
      href: `/${locale}/dashboard/debts`,
      label: t('debts'),
      active: pathname === `/${locale}/dashboard/debts`,
    },
  ]

  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
      <div className="px-6 flex gap-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px ${
              link.active
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
