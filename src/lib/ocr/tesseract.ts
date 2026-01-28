import { createWorker, Worker } from 'tesseract.js'

let worker: Worker | null = null

export interface OCRProgress {
  status: string
  progress: number
}

export interface OCRResult {
  text: string
  confidence: number
}

/**
 * Initialize the Tesseract worker (singleton pattern)
 */
async function getWorker(): Promise<Worker> {
  if (!worker) {
    worker = await createWorker('eng', 1, {
      logger: (m) => {
        // Log progress for debugging
        if (process.env.NODE_ENV === 'development') {
          console.log('[Tesseract]', m)
        }
      },
    })
  }
  return worker
}

/**
 * Perform OCR on an image
 */
export async function recognizeText(
  image: File | Blob | string,
  onProgress?: (progress: OCRProgress) => void
): Promise<OCRResult> {
  const tesseractWorker = await getWorker()

  // Set up progress tracking
  if (onProgress) {
    onProgress({ status: 'Initializing...', progress: 0 })
  }

  try {
    // Convert File to data URL if needed
    let imageData: string | Blob = image

    if (image instanceof File) {
      imageData = await fileToDataURL(image)
    }

    if (onProgress) {
      onProgress({ status: 'Processing image...', progress: 0.2 })
    }

    const result = await tesseractWorker.recognize(imageData)

    if (onProgress) {
      onProgress({ status: 'Complete', progress: 1 })
    }

    return {
      text: result.data.text,
      confidence: result.data.confidence / 100, // Normalize to 0-1
    }
  } catch (error) {
    console.error('OCR Error:', error)
    throw new Error('Failed to process image. Please try again.')
  }
}

/**
 * Terminate the worker (call when component unmounts or app closes)
 */
export async function terminateWorker(): Promise<void> {
  if (worker) {
    await worker.terminate()
    worker = null
  }
}

/**
 * Convert a File to a data URL
 */
function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/**
 * Preprocess image for better OCR results
 * This uses canvas to apply basic image enhancements
 */
export async function preprocessImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    if (!ctx) {
      reject(new Error('Canvas context not available'))
      return
    }

    img.onload = () => {
      // Set canvas size
      canvas.width = img.width
      canvas.height = img.height

      // Draw original image
      ctx.drawImage(img, 0, 0)

      // Get image data for processing
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data

      // Convert to grayscale and increase contrast
      for (let i = 0; i < data.length; i += 4) {
        // Grayscale conversion using luminosity method
        const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114

        // Increase contrast
        const contrast = 1.5 // Contrast factor
        const factor = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255))
        const newValue = Math.min(255, Math.max(0, factor * (gray - 128) + 128))

        data[i] = newValue     // Red
        data[i + 1] = newValue // Green
        data[i + 2] = newValue // Blue
        // Alpha channel (data[i + 3]) remains unchanged
      }

      // Put processed image back
      ctx.putImageData(imageData, 0, 0)

      // Convert to blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('Failed to convert canvas to blob'))
          }
        },
        'image/jpeg',
        0.95
      )
    }

    img.onerror = () => reject(new Error('Failed to load image'))

    // Load the image from file
    const url = URL.createObjectURL(file)
    img.src = url
  })
}
