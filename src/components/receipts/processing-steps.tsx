'use client'

import { Check, Upload, Sparkles, FileCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

// OCR step removed - Vision LLM reads images directly (saves ~10-15s per receipt)
export type ProcessingStep = 'upload' | 'ocr' | 'parsing' | 'review' | 'complete'

interface ProcessingStepsProps {
  currentStep: ProcessingStep
  className?: string
}

const steps = [
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'parsing', label: 'AI Parsing', icon: Sparkles },
  { id: 'review', label: 'Review', icon: FileCheck },
]

// 'ocr' kept in type for backwards compat but maps to 'parsing' visually
const stepOrder: ProcessingStep[] = ['upload', 'parsing', 'review', 'complete']

export function ProcessingSteps({ currentStep, className }: ProcessingStepsProps) {
  const currentIndex = stepOrder.indexOf(currentStep)

  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-center justify-between relative">
        {/* Progress line background */}
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-stone-200 dark:bg-stone-800 mx-8" />

        {/* Active progress line */}
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-emerald-500 to-emerald-400 mx-8 transition-all duration-700 ease-out"
          style={{
            width: `calc(${Math.min(currentIndex / (steps.length - 1), 1) * 100}% - 4rem)`,
          }}
        />

        {steps.map((step, index) => {
          const stepIndex = stepOrder.indexOf(step.id as ProcessingStep)
          const isCompleted = currentIndex > stepIndex
          const isCurrent = currentIndex === stepIndex
          const isPending = currentIndex < stepIndex
          const Icon = step.icon

          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center gap-2">
              <div
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500',
                  isCompleted && 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30',
                  isCurrent && 'bg-white dark:bg-stone-900 border-2 border-emerald-500 text-emerald-600 dark:text-emerald-400 shadow-lg',
                  isPending && 'bg-stone-100 dark:bg-stone-800 text-stone-400 dark:text-stone-600'
                )}
              >
                {isCompleted ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <Icon
                    className={cn(
                      'w-5 h-5 transition-transform',
                      isCurrent && 'animate-pulse'
                    )}
                  />
                )}
              </div>
              <span
                className={cn(
                  'font-[family-name:var(--font-body)] text-xs font-medium transition-colors hidden sm:block',
                  isCompleted && 'text-emerald-600 dark:text-emerald-400',
                  isCurrent && 'text-stone-800 dark:text-stone-200',
                  isPending && 'text-stone-400 dark:text-stone-600'
                )}
              >
                {step.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function ProcessingStatus({
  step,
  progress,
}: {
  step: ProcessingStep
  progress?: number
}) {
  const messages: Record<ProcessingStep, string> = {
    upload: 'Ready to scan your receipt',
    ocr: 'AI is analyzing your receipt...', // Legacy - now skipped
    parsing: 'AI is extracting items and prices...',
    review: 'Review and edit the extracted data',
    complete: 'Receipt saved successfully!',
  }

  return (
    <div className="text-center space-y-2">
      <p className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400">
        {messages[step]}
      </p>
      {step === 'parsing' && typeof progress === 'number' && (
        <div className="w-48 mx-auto h-1.5 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-300"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}
    </div>
  )
}
