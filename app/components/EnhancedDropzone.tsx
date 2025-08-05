import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { 
  Upload, 
  File, 
  X, 
  CheckCircle, 
  AlertCircle, 
  FileText,
  Image,
  Archive,
  Loader2
} from 'lucide-react'

interface UploadedFile {
  file: File
  status: 'uploading' | 'success' | 'error'
  progress: number
  error?: string
  id: string
}

interface EnhancedDropzoneProps {
  onUpload: (files: File[]) => Promise<void>
  maxFiles?: number
  maxSize?: number // in bytes
  acceptedTypes?: string[]
  className?: string
}

export default function EnhancedDropzone({ 
  onUpload, 
  maxFiles = 10, 
  maxSize = 10 * 1024 * 1024, // 10MB
  acceptedTypes = [
    'application/pdf', 
    'text/plain', 
    'application/msword', 
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ],
  className = ''
}: EnhancedDropzoneProps) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isUploading, setIsUploading] = useState(false)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    setIsUploading(true)
    
    // Add files to the uploaded files list with uploading status
    const newFiles: UploadedFile[] = acceptedFiles.map(file => ({
      file,
      status: 'uploading',
      progress: 0,
      id: `${Date.now()}-${Math.random().toString(36).substring(7)}`
    }))
    
    setUploadedFiles(prev => [...prev, ...newFiles])

    try {
      // Simulate upload progress with more realistic progress updates
      for (let i = 0; i < newFiles.length; i++) {
        const fileUpload = newFiles[i]
        
        // Progressive progress updates
        const progressSteps = [0, 25, 50, 75, 90, 100]
        for (const progress of progressSteps) {
          await new Promise(resolve => setTimeout(resolve, 200))
          setUploadedFiles(prev => 
            prev.map(f => 
              f.id === fileUpload.id 
                ? { ...f, progress } 
                : f
            )
          )
        }
        
        // Attempt actual upload
        try {
          await onUpload([fileUpload.file])
          setUploadedFiles(prev => 
            prev.map(f => 
              f.id === fileUpload.id 
                ? { ...f, status: 'success', progress: 100 } 
                : f
            )
          )
        } catch (error) {
          setUploadedFiles(prev => 
            prev.map(f => 
              f.id === fileUpload.id 
                ? { 
                    ...f, 
                    status: 'error', 
                    progress: 0,
                    error: error instanceof Error ? error.message : 'Upload failed'
                  } 
                : f
            )
          )
        }
      }
    } finally {
      setIsUploading(false)
    }
  }, [onUpload])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: acceptedTypes.reduce((acc, type) => ({ ...acc, [type]: [] }), {}),
    maxFiles,
    maxSize,
    disabled: isUploading
  })

  const removeFile = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId))
  }

  const retryUpload = async (fileId: string) => {
    const fileToRetry = uploadedFiles.find(f => f.id === fileId)
    if (!fileToRetry) return

    setUploadedFiles(prev => 
      prev.map(f => 
        f.id === fileId 
          ? { ...f, status: 'uploading', progress: 0, error: undefined } 
          : f
      )
    )

    try {
      await onUpload([fileToRetry.file])
      setUploadedFiles(prev => 
        prev.map(f => 
          f.id === fileId 
            ? { ...f, status: 'success', progress: 100 } 
            : f
        )
      )
    } catch (error) {
      setUploadedFiles(prev => 
        prev.map(f => 
          f.id === fileId 
            ? { 
                ...f, 
                status: 'error', 
                progress: 0,
                error: error instanceof Error ? error.message : 'Upload failed'
              } 
            : f
        )
      )
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getFileIcon = (file: File) => {
    const type = file.type.toLowerCase()
    if (type.includes('pdf')) return <FileText className="h-5 w-5 text-red-500" />
    if (type.includes('image')) return <Image className="h-5 w-5 text-green-500" />
    if (type.includes('zip') || type.includes('rar')) return <Archive className="h-5 w-5 text-orange-500" />
    return <File className="h-5 w-5 text-gray-500" />
  }

  const successCount = uploadedFiles.filter(f => f.status === 'success').length
  const errorCount = uploadedFiles.filter(f => f.status === 'error').length
  const uploadingCount = uploadedFiles.filter(f => f.status === 'uploading').length

  return (
    <div className={`w-full ${className}`}>
      {/* Enhanced Dropzone */}
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200
          ${isDragActive && !isDragReject
            ? 'border-blue-500 bg-blue-50 scale-105' 
            : isDragReject
            ? 'border-red-500 bg-red-50'
            : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
          }
          ${isUploading ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className={`
              p-3 rounded-full transition-colors
              ${isDragActive 
                ? 'bg-blue-100' 
                : 'bg-gray-100'
              }
            `}>
              <Upload className={`h-8 w-8 ${
                isDragActive ? 'text-blue-600' : 'text-gray-400'
              }`} />
            </div>
          </div>

          {isDragActive ? (
            <div>
              <p className="text-blue-600 font-semibold text-lg">Drop files here</p>
              <p className="text-blue-500 text-sm">Release to upload</p>
            </div>
          ) : (
            <div>
              <p className="font-semibold text-gray-900 text-lg mb-2">
                Drag and drop files here
              </p>
              <p className="text-gray-600 mb-2">
                or <span className="text-blue-600 underline">browse files</span>
              </p>
              <p className="text-sm text-gray-500">
                Supports PDF, DOC, DOCX, TXT, XLS, XLSX up to {formatFileSize(maxSize)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Maximum {maxFiles} files
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Upload Progress Summary */}
      {uploadedFiles.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-gray-900">
              File Uploads ({uploadedFiles.length})
            </h4>
            <div className="flex items-center space-x-4 text-sm">
              {successCount > 0 && (
                <span className="text-green-600 flex items-center">
                  <CheckCircle className="h-4 w-4 mr-1" />
                  {successCount} completed
                </span>
              )}
              {uploadingCount > 0 && (
                <span className="text-blue-600 flex items-center">
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  {uploadingCount} uploading
                </span>
              )}
              {errorCount > 0 && (
                <span className="text-red-600 flex items-center">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  {errorCount} failed
                </span>
              )}
            </div>
          </div>
          
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {uploadedFiles.map((uploadedFile) => (
              <div 
                key={uploadedFile.id}
                className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
              >
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  {getFileIcon(uploadedFile.file)}
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {uploadedFile.file.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(uploadedFile.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  {/* Progress/Status */}
                  {uploadedFile.status === 'uploading' && (
                    <div className="flex items-center space-x-2">
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadedFile.progress}%` }}
                        />
                      </div>
                      <span className="text-sm text-blue-600 font-medium min-w-[3rem]">
                        {uploadedFile.progress}%
                      </span>
                    </div>
                  )}
                  
                  {uploadedFile.status === 'success' && (
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      <span className="text-sm text-green-600 font-medium">
                        Complete
                      </span>
                    </div>
                  )}
                  
                  {uploadedFile.status === 'error' && (
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="h-5 w-5 text-red-500" />
                      <button
                        onClick={() => retryUpload(uploadedFile.id)}
                        className="text-sm text-red-600 hover:text-red-800 font-medium underline"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {/* Remove Button */}
                  <button
                    onClick={() => removeFile(uploadedFile.id)}
                    className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                    disabled={uploadedFile.status === 'uploading'}
                  >
                    <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Statistics */}
          {uploadedFiles.length > 0 && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600 space-y-1">
                <div className="flex justify-between">
                  <span>Total files:</span>
                  <span className="font-medium">{uploadedFiles.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Successfully uploaded:</span>
                  <span className="font-medium text-green-600">{successCount}</span>
                </div>
                {errorCount > 0 && (
                  <div className="flex justify-between">
                    <span>Failed uploads:</span>
                    <span className="font-medium text-red-600">{errorCount}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}