import './globals.css'
import type { Metadata } from 'next'
import LabPanel from '@/components/lab/LabPanel'

export const metadata: Metadata = {
  title: 'code0.HDL - HDL Syntax & Live Execution',
  description: 'HDL syntax documentation and live execution environment for Verilog, BSV, and Chisel',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-50">
        <div className="flex h-screen flex-col">
          <header className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
            <div className="max-w-7xl mx-auto px-4 py-4">
              <h1 className="text-2xl font-bold">code0.HDL</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">HDL Syntax Documentation & Live Execution</p>
            </div>
          </header>
          {/* pb-11 keeps the collapsed lab bar from covering the last line of a doc. */}
          <main className="flex-1 overflow-auto pb-11">
            {children}
          </main>
        </div>
        {/* Rendered by the root layout so it survives navigation between docs. */}
        <LabPanel />
      </body>
    </html>
  )
}
