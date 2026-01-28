'use client'

import { useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Sparkles, Receipt, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ReceiptUpload } from '@/components/receipts/receipt-upload'
import { ReceiptPreview } from '@/components/receipts/receipt-preview'
import {
  ProcessingSteps,
  ProcessingStatus,
  type ProcessingStep,
} from '@/components/receipts/processing-steps'
// OCR removed - Vision LLM reads images directly (saves ~10-15s per receipt)
import { uploadReceiptImage } from '@/lib/supabase/storage'
import { createClient } from '@/lib/supabase/client'
import type { ParsedReceipt } from '@/lib/gemini/client'

interface QueuedFile {
  file: File
  id: string
}

interface SavedReceipt {
  id: string
  storeName: string | null
  total: number
}

export default function NewReceiptPage() {
  const router = useRouter()
  const [step, setStep] = useState<ProcessingStep>('upload')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [parsedData, setParsedData] = useState<ParsedReceipt | null>(null)
  const [currentFile, setCurrentFile] = useState<File | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  // Multi-file queue state
  const [fileQueue, setFileQueue] = useState<QueuedFile[]>([])
  const [currentFileIndex, setCurrentFileIndex] = useState(0)
  const [savedReceipts, setSavedReceipts] = useState<SavedReceipt[]>([])
  const [isProcessingQueue, setIsProcessingQueue] = useState(false)

  // Get user ID on mount
  useEffect(() => {
    const getUser = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
      }
    }
    getUser()
  }, [])

  const totalFiles = fileQueue.length
  const isMultiFile = totalFiles > 1
  const hasMoreFiles = currentFileIndex < totalFiles - 1

  const processReceipt = useCallback(async (file: File) => {
    setCurrentFile(file)
    setError(null)

    try {
      // Skip OCR - Vision LLM reads the image directly (saves 10-15s per receipt)
      setStep('parsing')
      setProgress(0.2)

      // Convert file to base64 for vision API
      const base64 = await fileToBase64(file)
      setProgress(0.4)

      // Call the parsing API with Vision (no OCR needed)
      const response = await fetch('/api/receipts/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type,
          useVision: true,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to parse receipt')
      }

      const result = await response.json()
      setProgress(1)

      // Step 3: Review
      setParsedData(result.data)
      setStep('review')
    } catch (err) {
      console.error('Processing error:', err)
      setError(err instanceof Error ? err.message : 'An error occurred')
      setStep('upload')
    }
  }, [])

  const handleFilesSelected = useCallback(async (files: File[]) => {
    if (files.length === 0) return

    // Create queue with unique IDs
    const queue: QueuedFile[] = files.map((file, idx) => ({
      file,
      id: `${file.name}-${Date.now()}-${idx}`,
    }))

    setFileQueue(queue)
    setCurrentFileIndex(0)
    setSavedReceipts([])
    setIsProcessingQueue(true)

    // Start processing the first file
    await processReceipt(queue[0].file)
  }, [processReceipt])

  const handleSave = async (data: ParsedReceipt) => {
    if (!userId || !currentFile) {
      throw new Error('User not authenticated')
    }

    try {
      // Upload image to Supabase storage
      const { url: imageUrl, path: storagePath } = await uploadReceiptImage(currentFile, userId)

      // Map parsed data to API format with image URLs
      const receiptData = {
        store_name: data.store.name,
        store_address: data.store.address,
        store_phone: data.store.phone,
        receipt_date: data.date,
        receipt_number: data.receiptNumber,
        subtotal: data.subtotal,
        tax: data.tax,
        total: data.total,
        payment_method: data.paymentMethod,
        confidence_score: data.confidence,
        image_url: imageUrl,
        image_storage_path: storagePath,
        items: data.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          category: item.category,
          isTaxable: item.isTaxable,
          isDiscounted: item.isDiscounted,
          originalPrice: item.originalPrice,
        })),
      }

      const response = await fetch('/api/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(receiptData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save receipt')
      }

      const savedReceipt = await response.json()

      // Track saved receipt
      setSavedReceipts(prev => [...prev, {
        id: savedReceipt.data?.id || savedReceipt.id,
        storeName: data.store.name,
        total: data.total,
      }])

      // Check if there are more files in the queue
      if (hasMoreFiles) {
        // Move to next file
        const nextIndex = currentFileIndex + 1
        setCurrentFileIndex(nextIndex)
        setParsedData(null)
        setCurrentFile(null)

        // Process next file
        await processReceipt(fileQueue[nextIndex].file)
      } else {
        // All done
        setIsProcessingQueue(false)
        setStep('complete')
      }
    } catch (err) {
      throw err
    }
  }

  const handleSkip = async () => {
    // Skip current file and move to next
    if (hasMoreFiles) {
      const nextIndex = currentFileIndex + 1
      setCurrentFileIndex(nextIndex)
      setParsedData(null)
      setCurrentFile(null)
      setError(null)

      await processReceipt(fileQueue[nextIndex].file)
    } else {
      // No more files, complete
      setIsProcessingQueue(false)
      setStep('complete')
    }
  }

  const handleReset = () => {
    setStep('upload')
    setProgress(0)
    setError(null)
    setParsedData(null)
    setCurrentFile(null)
    setFileQueue([])
    setCurrentFileIndex(0)
    setSavedReceipts([])
    setIsProcessingQueue(false)
  }

  const handleViewReceipts = () => {
    router.push('/receipts')
  }

  const handleUploadMore = () => {
    handleReset()
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/receipts">
          <Button
            variant="ghost"
            size="icon"
            className="w-9 h-9 text-stone-500 hover:text-stone-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl text-stone-800 dark:text-stone-100">
            Scan Receipt{isMultiFile ? 's' : ''}
          </h1>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
            {isMultiFile && isProcessingQueue
              ? `Processing ${currentFileIndex + 1} of ${totalFiles} receipts`
              : 'Upload or capture receipts to extract items'}
          </p>
        </div>
      </div>

      {/* Multi-file progress indicator */}
      {isMultiFile && isProcessingQueue && step !== 'complete' && (
        <div className="mb-6">
          <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900">
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-center mb-1">
                <span className="font-[family-name:var(--font-body)] text-sm font-medium text-emerald-800 dark:text-emerald-200">
                  Receipt {currentFileIndex + 1} of {totalFiles}
                </span>
                <span className="font-[family-name:var(--font-body)] text-xs text-emerald-600 dark:text-emerald-400">
                  {savedReceipts.length} saved
                </span>
              </div>
              <div className="h-2 bg-emerald-200 dark:bg-emerald-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-300"
                  style={{ width: `${((currentFileIndex) / totalFiles) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Processing steps indicator */}
      <ProcessingSteps currentStep={step} className="mb-8" />

      {/* Main content */}
      <div className="space-y-6">
        {/* Upload state */}
        {step === 'upload' && (
          <>
            <ReceiptUpload onImageSelect={handleFilesSelected} />
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl">
                <p className="font-[family-name:var(--font-body)] text-sm text-red-600 dark:text-red-400">
                  {error}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 text-red-600 hover:text-red-700 hover:bg-red-100"
                  onClick={handleReset}
                >
                  Try Again
                </Button>
              </div>
            )}
          </>
        )}

        {/* Processing state - Vision LLM only, no OCR */}
        {step === 'parsing' && (
          <div className="py-16">
            <div className="flex flex-col items-center gap-6">
              {/* Animated processing indicator */}
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                </div>
                {/* Rotating ring */}
                <div className="absolute inset-0 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              </div>

              <ProcessingStatus step={step} progress={progress} />

              {/* Show preview image during processing */}
              {currentFile && (
                <div className="w-48 h-64 rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800 shadow-lg">
                  <img
                    src={URL.createObjectURL(currentFile)}
                    alt="Processing receipt"
                    className="w-full h-full object-cover opacity-50"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Review state */}
        {step === 'review' && parsedData && (
          <>
            <ReceiptPreview
              data={parsedData}
              onSave={handleSave}
              onCancel={isMultiFile ? handleSkip : handleReset}
              cancelLabel={isMultiFile && hasMoreFiles ? 'Skip This Receipt' : undefined}
            />
            {/* Skip button for multi-file mode */}
            {isMultiFile && hasMoreFiles && (
              <div className="flex justify-center">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-stone-500 hover:text-stone-700"
                  onClick={handleSkip}
                >
                  Skip and continue to next receipt
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            )}
          </>
        )}

        {/* Complete state */}
        {step === 'complete' && (
          <div className="py-12">
            <div className="flex flex-col items-center gap-6 text-center">
              <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center animate-bounce-once">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl text-stone-800 dark:text-stone-100">
                  {savedReceipts.length > 1
                    ? `${savedReceipts.length} Receipts Saved!`
                    : 'Receipt Saved!'}
                </h2>
                <p className="font-[family-name:var(--font-body)] text-stone-500 mt-1">
                  Your receipt{savedReceipts.length !== 1 ? 's have' : ' has'} been processed and stored.
                </p>
              </div>

              {/* Summary of saved receipts */}
              {savedReceipts.length > 0 && (
                <div className="w-full max-w-sm bg-stone-50 dark:bg-stone-900/50 rounded-xl p-4 space-y-2">
                  <h3 className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-600 dark:text-stone-400 text-left">
                    Summary
                  </h3>
                  {savedReceipts.map((receipt, idx) => (
                    <div
                      key={receipt.id}
                      className="flex justify-between items-center py-2 border-b border-stone-200 dark:border-stone-800 last:border-0"
                    >
                      <span className="font-[family-name:var(--font-body)] text-sm text-stone-700 dark:text-stone-300">
                        {receipt.storeName || `Receipt ${idx + 1}`}
                      </span>
                      <span className="font-[family-name:var(--font-body)] text-sm font-medium text-emerald-600 dark:text-emerald-400">
                        ${receipt.total.toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-stone-300 dark:border-stone-700">
                    <span className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-800 dark:text-stone-200">
                      Total
                    </span>
                    <span className="font-[family-name:var(--font-display)] text-lg font-medium text-emerald-600 dark:text-emerald-400">
                      ${savedReceipts.reduce((sum, r) => sum + r.total, 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-3 w-full max-w-sm">
                <Button
                  variant="outline"
                  className="flex-1 h-11 font-[family-name:var(--font-body)]"
                  onClick={handleUploadMore}
                >
                  Upload More
                </Button>
                <Button
                  className="flex-1 h-11 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-emerald-500/25"
                  onClick={handleViewReceipts}
                >
                  View Receipts
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Helper function to convert File to base64
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // Remove data URL prefix to get just the base64
      const base64 = result.split(',')[1]
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
