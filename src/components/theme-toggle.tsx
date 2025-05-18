
'use client';

import { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const [theme, setTheme] = useState('dark'); // Default to dark

  useEffect(() => {
    const storedTheme = localStorage.getItem('theme');
    if (storedTheme) {
      setTheme(storedTheme);
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'dark' ? 'light' : 'dark'));
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      className="w-full justify-start px-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8"
    >
      {theme === 'dark' ? (
        <Sun className="h-[1.2rem] w-[1.2rem] group-data-[collapsible=icon]:h-4 group-data-[collapsible=icon]:w-4" />
      ) : (
        <Moon className="h-[1.2rem] w-[1.2rem] group-data-[collapsible=icon]:h-4 group-data-[collapsible=icon]:w-4" />
      )}
      <span className="sr-only group-data-[collapsible=icon]:not-sr-only">Toggle theme</span>
       <span className="ml-2 group-data-[collapsible=icon]:hidden">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
    </Button>
  );
}
