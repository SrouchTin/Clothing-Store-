'use client';

import React, { useState, useEffect } from 'react';
import "@/app/globals.css"; // Imports your global stylesheet rules

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  // 🌟 Fires only when safely running on the client browser engine
  useEffect(() => {
    setMounted(true);
  }, []);

  // While pre-rendering on the server, output a clean matching document shell 
  // without evaluating dynamic elements or checking localStorage
  if (!mounted) {
    return (
      <html lang="en">
        <body className="bg-slate-50 antialiased min-h-screen unified-loading-shim" />
      </html>
    );
  }

  return (
    <html lang="en">
      <body 
        className="bg-slate-50 text-slate-900 antialiased min-h-screen"
        style={{ fontFamily: "'Figtree', sans-serif" }} // Applies your clean custom typography
      >
        {children}
      </body>
    </html>
  );
}