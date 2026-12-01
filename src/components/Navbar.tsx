'use client';

import { Home, TrendingUp, Settings, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: 'Profile & Setup', icon: <Home size={20} /> },
  { href: '/interview', label: 'Practice Interview', icon: <User size={20} /> },
  { href: '/dashboard', label: 'Progress Dashboard', icon: <TrendingUp size={20} /> },
  { href: '/admin', label: 'Admin Panel', icon: <Settings size={20} /> },
];

export default function Navbar() {
  const pathname = usePathname();
  
  return (
    <nav className="bg-secondary/50 backdrop-blur-sm rounded-lg p-2">
      <ul className="flex space-x-2">
        {navItems.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                pathname === item.href
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}