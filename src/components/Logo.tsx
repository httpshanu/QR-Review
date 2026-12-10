import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

interface LogoProps {
  className?: string;
  variant?: 'light' | 'dark'; // 'light' means the logo is placed on a light background, 'dark' means on dark background
  height?: number;
  width?: number;
  showTagline?: boolean;
}

export default function Logo({
  className = '',
  variant = 'light',
  height = 42,
  width = 170,
}: LogoProps) {
  if (variant === 'dark') {
    return (
      <div className={`inline-flex items-center bg-white px-2.5 py-1 rounded-xl shadow-xs ${className}`}>
        <img
          src="/logo.png"
          alt="QR Review Booster - Scan Rate Review Grow"
          className="h-9 w-auto object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center ${className}`}>
      <img
        src="/logo.png"
        alt="QR Review Booster - Scan Rate Review Grow"
        className="h-10 sm:h-11 w-auto object-contain"
      />
    </div>
  );
}
