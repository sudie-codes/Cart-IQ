'use client'

import { Instrument_Serif, DM_Sans } from 'next/font/google'
import Link from 'next/link'
import { ShoppingCart, Apple, Carrot, Milk, Beef, Cookie } from 'lucide-react'
import { useEffect, useState } from 'react'

const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-display',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
})

function FloatingItem({
  children,
  className,
  delay = 0
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  return (
    <div
      className={`absolute transition-all duration-1000 ease-out ${className} ${
        mounted
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-8'
      }`}
    >
      {children}
    </div>
  )
}

function ReceiptIllustration() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 200)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="relative w-64 h-80">
      {/* Receipt shadow */}
      <div
        className={`absolute inset-0 bg-emerald-900/10 rounded-lg blur-2xl transition-all duration-1000 ${
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
        style={{ transform: 'translateY(20px)' }}
      />

      {/* Receipt paper */}
      <div
        className={`absolute inset-0 bg-gradient-to-b from-white to-stone-50 rounded-t-lg shadow-2xl transition-all duration-700 origin-top ${
          visible ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-0'
        }`}
        style={{
          backgroundImage: `repeating-linear-gradient(
            transparent,
            transparent 23px,
            rgba(0,0,0,0.03) 23px,
            rgba(0,0,0,0.03) 24px
          )`,
        }}
      >
        {/* Receipt header */}
        <div className="p-4 border-b border-dashed border-stone-200">
          <div className="flex items-center gap-2 justify-center">
            <ShoppingCart className="w-5 h-5 text-emerald-600" />
            <span className={`${instrumentSerif.className} text-lg text-stone-800`}>
              Cart-IQ
            </span>
          </div>
          <p className="text-[10px] text-stone-400 text-center mt-1">
            Smart Receipt Tracking
          </p>
        </div>

        {/* Receipt items */}
        <div className="p-4 space-y-2">
          {[
            { name: 'Organic Apples', price: '4.99' },
            { name: 'Sourdough Bread', price: '6.50' },
            { name: 'Almond Milk', price: '5.99' },
            { name: 'Free Range Eggs', price: '7.99' },
            { name: 'Fresh Spinach', price: '3.49' },
          ].map((item, i) => (
            <div
              key={item.name}
              className={`flex justify-between text-xs transition-all duration-500 ${
                visible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
              }`}
              style={{ transitionDelay: `${600 + i * 100}ms` }}
            >
              <span className="text-stone-600">{item.name}</span>
              <span className="text-stone-800 font-medium">${item.price}</span>
            </div>
          ))}

          <div className="border-t border-dashed border-stone-200 pt-2 mt-3">
            <div className="flex justify-between text-sm font-medium">
              <span className="text-stone-700">Total</span>
              <span className="text-emerald-600">$28.96</span>
            </div>
          </div>
        </div>

        {/* Receipt tear edge */}
        <div className="absolute -bottom-2 left-0 right-0 h-4 overflow-hidden">
          <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="w-full h-full">
            <path
              d="M0,0 L5,10 L10,0 L15,10 L20,0 L25,10 L30,0 L35,10 L40,0 L45,10 L50,0 L55,10 L60,0 L65,10 L70,0 L75,10 L80,0 L85,10 L90,0 L95,10 L100,0"
              fill="white"
              className="drop-shadow-sm"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className={`${instrumentSerif.variable} ${dmSans.variable} min-h-screen flex`}>
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] relative overflow-hidden bg-gradient-to-br from-emerald-50 via-stone-50 to-amber-50/30">
        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage: `
              linear-gradient(to right, #22c55e 1px, transparent 1px),
              linear-gradient(to bottom, #22c55e 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
          }}
        />

        {/* Gradient orbs */}
        <div className="absolute top-20 left-20 w-72 h-72 bg-emerald-200/40 rounded-full blur-3xl" />
        <div className="absolute bottom-40 right-10 w-96 h-96 bg-amber-100/50 rounded-full blur-3xl" />

        {/* Floating grocery icons */}
        <FloatingItem className="top-[15%] left-[10%]" delay={400}>
          <div className="p-3 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-emerald-900/5 border border-white/50">
            <Apple className="w-8 h-8 text-red-400" />
          </div>
        </FloatingItem>

        <FloatingItem className="top-[25%] right-[15%]" delay={600}>
          <div className="p-3 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-emerald-900/5 border border-white/50">
            <Carrot className="w-8 h-8 text-orange-400" />
          </div>
        </FloatingItem>

        <FloatingItem className="bottom-[30%] left-[15%]" delay={800}>
          <div className="p-3 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-emerald-900/5 border border-white/50">
            <Milk className="w-8 h-8 text-blue-300" />
          </div>
        </FloatingItem>

        <FloatingItem className="bottom-[20%] right-[20%]" delay={1000}>
          <div className="p-3 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-emerald-900/5 border border-white/50">
            <Cookie className="w-8 h-8 text-amber-500" />
          </div>
        </FloatingItem>

        <FloatingItem className="top-[60%] right-[35%]" delay={700}>
          <div className="p-3 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-emerald-900/5 border border-white/50">
            <Beef className="w-8 h-8 text-rose-400" />
          </div>
        </FloatingItem>

        {/* Main content */}
        <div className="relative z-10 flex flex-col items-center justify-center w-full px-12">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 mb-12 group">
            <div className="relative">
              <div className="absolute inset-0 bg-emerald-500 rounded-xl blur-lg opacity-30 group-hover:opacity-50 transition-opacity" />
              <div className="relative p-3 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-lg">
                <ShoppingCart className="w-8 h-8 text-white" />
              </div>
            </div>
            <span className={`${instrumentSerif.className} text-4xl text-stone-800 tracking-tight`}>
              Cart-IQ
            </span>
          </Link>

          {/* Receipt illustration */}
          <ReceiptIllustration />

          {/* Tagline */}
          <div className="mt-12 text-center max-w-sm">
            <h2 className={`${instrumentSerif.className} text-2xl text-stone-800 mb-3`}>
              Smart grocery tracking
            </h2>
            <p className="font-[family-name:var(--font-body)] text-stone-500 text-sm leading-relaxed">
              Scan receipts, track spending, and discover savings with AI-powered insights for your household.
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel - Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-white dark:bg-stone-950">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-2 mb-10">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
            <span className={`${instrumentSerif.className} text-2xl text-stone-800 dark:text-stone-100`}>
              Cart-IQ
            </span>
          </div>

          {children}
        </div>
      </div>
    </div>
  )
}
