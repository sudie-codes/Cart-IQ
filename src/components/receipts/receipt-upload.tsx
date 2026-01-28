'use client'

import { useState, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Camera, Upload, Image as ImageIcon, X, Receipt } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FileWithPreview {
  file: File
  preview: string
  id: string
}

interface ReceiptUploadProps {
  onImageSelect: (files: File[]) => void
  isProcessing?: boolean
}

export function ReceiptUpload({ onImageSelect, isProcessing }: ReceiptUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<FileWithPreview[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)

  const validateFile = useCallback((file: File): boolean => {
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
    if (!validTypes.includes(file.type)) {
      return false
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return false
    }

    return true
  }, [])

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const fileArray = Array.from(files)
      const validFiles = fileArray.filter(validateFile)

      if (validFiles.length === 0) {
        alert('Please select valid image files (JPEG, PNG, WebP, or HEIC, max 10MB)')
        return
      }

      if (validFiles.length !== fileArray.length) {
        alert(`${fileArray.length - validFiles.length} file(s) were skipped due to invalid format or size`)
      }

      // Create previews for all valid files
      const newFiles: FileWithPreview[] = validFiles.map(file => ({
        file,
        preview: URL.createObjectURL(file),
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      }))

      setSelectedFiles(prev => [...prev, ...newFiles])
    },
    [validateFile]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)

      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files)
      }
    },
    [handleFiles]
  )

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files)
    }
    // Reset input value to allow selecting the same file again
    e.target.value = ''
  }

  const handleRemoveFile = (id: string) => {
    setSelectedFiles(prev => {
      const fileToRemove = prev.find(f => f.id === id)
      if (fileToRemove) {
        URL.revokeObjectURL(fileToRemove.preview)
      }
      return prev.filter(f => f.id !== id)
    })
  }

  const handleClear = () => {
    selectedFiles.forEach(f => URL.revokeObjectURL(f.preview))
    setSelectedFiles([])
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (cameraInputRef.current) cameraInputRef.current.value = ''
  }

  const handleProcess = () => {
    if (selectedFiles.length > 0) {
      onImageSelect(selectedFiles.map(f => f.file))
    }
  }

  // Show multi-file preview if files are selected
  if (selectedFiles.length > 0) {
    return (
      <div className="space-y-4">
        {/* File count header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
                {selectedFiles.length} receipt{selectedFiles.length !== 1 ? 's' : ''} ready
              </h3>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-500">
                Click Process to scan {selectedFiles.length > 1 ? 'all' : 'the'} receipt{selectedFiles.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          {!isProcessing && (
            <Button
              variant="ghost"
              size="sm"
              className="text-stone-500 hover:text-stone-700"
              onClick={handleClear}
            >
              Clear all
            </Button>
          )}
        </div>

        {/* Thumbnail grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {selectedFiles.map((fileData, index) => (
            <div
              key={fileData.id}
              className="relative group aspect-[3/4] rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800 shadow-sm hover:shadow-md transition-shadow"
            >
              <img
                src={fileData.preview}
                alt={`Receipt ${index + 1}`}
                className="w-full h-full object-cover"
              />

              {/* Index badge */}
              <div className="absolute top-2 left-2 w-6 h-6 rounded-full bg-stone-900/70 text-white text-xs font-medium flex items-center justify-center">
                {index + 1}
              </div>

              {/* Remove button */}
              {!isProcessing && (
                <button
                  onClick={() => handleRemoveFile(fileData.id)}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Processing overlay */}
              {isProcessing && (
                <div className="absolute inset-0 bg-white/60 dark:bg-stone-900/60 backdrop-blur-[2px] flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
          ))}

          {/* Add more button */}
          {!isProcessing && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="aspect-[3/4] rounded-xl border-2 border-dashed border-stone-300 dark:border-stone-700 hover:border-emerald-400 dark:hover:border-emerald-600 flex flex-col items-center justify-center gap-2 transition-colors group"
            >
              <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-stone-800 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/30 flex items-center justify-center transition-colors">
                <Upload className="w-4 h-4 text-stone-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
              </div>
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                Add more
              </span>
            </button>
          )}
        </div>

        {/* Action buttons */}
        {!isProcessing && (
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1 h-11 font-[family-name:var(--font-body)]"
              onClick={handleClear}
            >
              Start Over
            </Button>
            <Button
              className="flex-1 h-11 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-emerald-500/25"
              onClick={handleProcess}
            >
              Process {selectedFiles.length > 1 ? `All ${selectedFiles.length} Receipts` : 'Receipt'}
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          'relative rounded-2xl border-2 border-dashed transition-all duration-300 overflow-hidden',
          isDragging
            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20'
            : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/50 hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/10'
        )}
      >
        {/* Paper texture overlay */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          }}
        />

        <div className="relative p-8 sm:p-12 flex flex-col items-center justify-center min-h-[300px]">
          {/* Icon */}
          <div
            className={cn(
              'w-20 h-20 rounded-2xl flex items-center justify-center mb-6 transition-all duration-300',
              isDragging
                ? 'bg-emerald-100 dark:bg-emerald-900/40 scale-110'
                : 'bg-stone-100 dark:bg-stone-800'
            )}
          >
            <ImageIcon
              className={cn(
                'w-10 h-10 transition-colors',
                isDragging
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-stone-400 dark:text-stone-500'
              )}
            />
          </div>

          {/* Text */}
          <h3 className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100 mb-2">
            {isDragging ? 'Drop your receipts here' : 'Upload your receipts'}
          </h3>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 dark:text-stone-400 text-center max-w-xs mb-6">
            Drag and drop one or multiple receipt images, or use the buttons below
          </p>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            {/* Camera button - mobile focused */}
            <Button
              variant="outline"
              className="h-12 px-6 font-[family-name:var(--font-body)] border-stone-300 dark:border-stone-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 hover:border-emerald-400 dark:hover:border-emerald-600 group"
              onClick={() => cameraInputRef.current?.click()}
            >
              <Camera className="w-5 h-5 mr-2 text-stone-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
              Take Photo
            </Button>

            {/* Upload button */}
            <Button
              className="h-12 px-6 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-emerald-500/25"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-5 h-5 mr-2" />
              Choose Files
            </Button>
          </div>

          {/* File type hint */}
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 mt-4">
            Supports JPEG, PNG, WebP, HEIC (max 10MB each)
          </p>
        </div>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  )
}
