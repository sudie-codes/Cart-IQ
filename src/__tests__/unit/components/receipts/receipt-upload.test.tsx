import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReceiptUpload } from '@/components/receipts/receipt-upload'

// Mock URL.createObjectURL and revokeObjectURL
const mockCreateObjectURL = vi.fn(() => 'blob:test-url')
const mockRevokeObjectURL = vi.fn()
vi.stubGlobal('URL', {
  ...URL,
  createObjectURL: mockCreateObjectURL,
  revokeObjectURL: mockRevokeObjectURL,
})

// Mock window.alert
const mockAlert = vi.fn()
vi.stubGlobal('alert', mockAlert)

describe('ReceiptUpload Component', () => {
  const mockOnImageSelect = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function createMockFile(
    name: string,
    type: string,
    size: number = 1024
  ): File {
    const file = new File([''], name, { type })
    Object.defineProperty(file, 'size', { value: size })
    return file
  }

  describe('Initial Render', () => {
    it('should render upload zone with drop area', () => {
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      expect(screen.getByText('Upload your receipts')).toBeInTheDocument()
      expect(screen.getByText(/Drag and drop/)).toBeInTheDocument()
    })

    it('should render Take Photo button', () => {
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      expect(screen.getByRole('button', { name: /Take Photo/i })).toBeInTheDocument()
    })

    it('should render Choose Files button', () => {
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      expect(screen.getByRole('button', { name: /Choose Files/i })).toBeInTheDocument()
    })

    it('should display supported file formats hint', () => {
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      expect(screen.getByText(/Supports JPEG, PNG, WebP, HEIC/)).toBeInTheDocument()
    })
  })

  describe('File Validation', () => {
    it('should accept valid image files (JPEG)', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      // Should show preview state
      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })
    })

    it('should accept valid image files (PNG)', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.png', 'image/png', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })
    })

    it('should accept valid image files (WebP)', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.webp', 'image/webp', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })
    })

    it('should accept valid image files (HEIC)', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.heic', 'image/heic', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })
    })

    it('should reject invalid file types', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('document.pdf', 'application/pdf', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      expect(mockAlert).toHaveBeenCalledWith(
        expect.stringContaining('Please select valid image files')
      )
    })

    it('should reject files over 10MB', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      // 15MB file (exceeds 10MB limit)
      const file = createMockFile('large-receipt.jpg', 'image/jpeg', 15 * 1024 * 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      expect(mockAlert).toHaveBeenCalledWith(
        expect.stringContaining('Please select valid image files')
      )
    })
  })

  describe('Multiple File Handling', () => {
    it('should handle multiple file selection', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const files = [
        createMockFile('receipt1.jpg', 'image/jpeg', 1024),
        createMockFile('receipt2.png', 'image/png', 1024),
        createMockFile('receipt3.webp', 'image/webp', 1024),
      ]

      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement
      await user.upload(input, files)

      await waitFor(() => {
        expect(screen.getByText(/3 receipts ready/)).toBeInTheDocument()
      })
    })

    it('should filter out invalid files from batch', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const files = [
        createMockFile('receipt1.jpg', 'image/jpeg', 1024), // valid
        createMockFile('document.pdf', 'application/pdf', 1024), // invalid
        createMockFile('receipt2.png', 'image/png', 1024), // valid
      ]

      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement
      await user.upload(input, files)

      // Should show alert about skipped files
      expect(mockAlert).toHaveBeenCalledWith(
        expect.stringContaining('1 file(s) were skipped')
      )

      // Should show 2 valid files
      await waitFor(() => {
        expect(screen.getByText(/2 receipts ready/)).toBeInTheDocument()
      })
    })
  })

  describe('Drag and Drop', () => {
    it('should show drag state when dragging over', () => {
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const dropZone = screen.getByText('Upload your receipts').closest('div')?.parentElement?.parentElement?.parentElement

      fireEvent.dragOver(dropZone!)

      expect(screen.getByText('Drop your receipts here')).toBeInTheDocument()
    })

    it('should handle drop event', async () => {
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const dropZone = screen.getByText('Upload your receipts').closest('div')?.parentElement?.parentElement?.parentElement

      const dataTransfer = {
        files: [file],
        items: [{ kind: 'file', type: file.type, getAsFile: () => file }],
        types: ['Files'],
      }

      fireEvent.drop(dropZone!, { dataTransfer })

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })
    })
  })

  describe('Preview State', () => {
    it('should show image preview', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        const previewImg = screen.getByAltText('Receipt 1')
        expect(previewImg).toBeInTheDocument()
      })
    })

    it('should create object URL for preview', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      expect(mockCreateObjectURL).toHaveBeenCalledWith(file)
    })

    it('should show Clear all button in preview state', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Clear all/i })).toBeInTheDocument()
      })
    })

    it('should show Process button in preview state', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Process Receipt/i })).toBeInTheDocument()
      })
    })
  })

  describe('File Removal', () => {
    it('should remove file when clicking remove button', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const files = [
        createMockFile('receipt1.jpg', 'image/jpeg', 1024),
        createMockFile('receipt2.png', 'image/png', 1024),
      ]

      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement
      await user.upload(input, files)

      await waitFor(() => {
        expect(screen.getByText(/2 receipts ready/)).toBeInTheDocument()
      })

      // Find and click the remove button on the first image
      const removeButtons = screen.getAllByRole('button').filter(btn =>
        btn.querySelector('svg.lucide-x')
      )

      await user.click(removeButtons[0])

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })
    })

    it('should revoke object URL when removing file', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })

      const removeButton = screen.getAllByRole('button').find(btn =>
        btn.querySelector('svg.lucide-x')
      )

      await user.click(removeButton!)

      expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:test-url')
    })
  })

  describe('Clear All', () => {
    it('should clear all files when clicking Clear all', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const files = [
        createMockFile('receipt1.jpg', 'image/jpeg', 1024),
        createMockFile('receipt2.png', 'image/png', 1024),
      ]

      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement
      await user.upload(input, files)

      await waitFor(() => {
        expect(screen.getByText(/2 receipts ready/)).toBeInTheDocument()
      })

      const clearAllButton = screen.getByRole('button', { name: /Clear all/i })
      await user.click(clearAllButton)

      // Should return to initial upload state
      await waitFor(() => {
        expect(screen.getByText('Upload your receipts')).toBeInTheDocument()
      })
    })
  })

  describe('Processing', () => {
    it('should call onImageSelect with files when clicking Process', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })

      const processButton = screen.getByRole('button', { name: /Process Receipt/i })
      await user.click(processButton)

      expect(mockOnImageSelect).toHaveBeenCalledWith([file])
    })

    it('should disable remove buttons when processing', async () => {
      const user = userEvent.setup()
      render(<ReceiptUpload onImageSelect={mockOnImageSelect} isProcessing={true} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })

      // Remove buttons should not be visible during processing
      const removeButtons = screen.queryAllByRole('button').filter(btn =>
        btn.querySelector('svg.lucide-x')
      )

      expect(removeButtons).toHaveLength(0)
    })

    it('should show processing overlay when isProcessing is true', async () => {
      const user = userEvent.setup()
      const { rerender } = render(<ReceiptUpload onImageSelect={mockOnImageSelect} />)

      const file = createMockFile('receipt.jpg', 'image/jpeg', 1024)
      const input = document.querySelector('input[type="file"]:not([capture])') as HTMLInputElement

      await user.upload(input, file)

      await waitFor(() => {
        expect(screen.getByText(/1 receipt.* ready/)).toBeInTheDocument()
      })

      // Rerender with isProcessing=true
      rerender(<ReceiptUpload onImageSelect={mockOnImageSelect} isProcessing={true} />)

      // Should show processing spinner (the spinning div)
      expect(document.querySelector('.animate-spin')).toBeInTheDocument()
    })
  })
})
