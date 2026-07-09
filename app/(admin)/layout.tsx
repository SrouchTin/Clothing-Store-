'use client';

import React, { useEffect, useState } from 'react';
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin-sidebar"; 

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex min-h-screen w-full bg-slate-50 items-center justify-center">
        <p className="text-xs font-semibold tracking-widest text-slate-400 animate-pulse">
          INITIALIZING MANAGEMENT INTERFACE...
        </p>
      </div>
    );
  }

  return (
    <SidebarProvider>
      {/* 🌟 Inject Google Fonts Link directly into your Layout wrapper */}
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,300..900;1,300..900&display=swap');
      `}} />

      {/* 🌟 Assigned font-family property inline to cover all children widgets */}
      <div 
        className="flex min-h-screen w-full bg-slate-50 text-slate-900 antialiased"
        style={{ fontFamily: "'Figtree', sans-serif" }}
      >
        {/* Left sidebar menu drawer component */}
        <AdminSidebar />
        
        {/* Main Content Pane wrapper */}
        <main className="flex-1 w-full flex flex-col min-h-screen overflow-x-hidden">
          {/* Header row area layout panels */}
          <header className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-200 px-6 bg-white shadow-sm">
            <SidebarTrigger className="text-slate-500 hover:text-slate-900" />
            <div className="h-4 w-[1px] bg-slate-200 mx-2" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Live Control Console
            </span>
          </header>
          
          {/* Main inner dashboard page render workspace view */}
          <div className="flex-1 p-6 md:p-8 bg-slate-50/60">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}