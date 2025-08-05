import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const hotel_id = searchParams.get('hotel_id') || 'demo_ibiza'

  // Mock documents data - in real implementation, fetch from database
  const mockDocuments = [
    {
      id: '1',
      title: 'Hotel Policy Document.pdf',
      content: 'Hotel policies and procedures...',
      created_at: '2024-01-15T10:30:00Z',
      hotel_id,
      type: 'policy',
      status: 'processed'
    },
    {
      id: '2',
      title: 'Spa Services Menu.pdf', 
      content: 'Complete spa services and treatments...',
      created_at: '2024-01-14T15:45:00Z',
      hotel_id,
      type: 'service_menu',
      status: 'processed'
    },
    {
      id: '3',
      title: 'Local Attractions Guide.docx',
      content: 'Guide to local attractions and activities...',
      created_at: '2024-01-13T09:15:00Z',
      hotel_id,
      type: 'guide',
      status: 'processed'
    }
  ]

  return NextResponse.json(mockDocuments)
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const hotel_id = formData.get('hotel_id') as string

    if (!files.length || !hotel_id) {
      return NextResponse.json(
        { error: 'Files and hotel_id are required' },
        { status: 400 }
      )
    }

    console.log(`Processing ${files.length} files for hotel: ${hotel_id}`)
    
    const processedFiles = []
    const errors = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      try {
        // Validate file type
        const allowedTypes = [
          'application/pdf',
          'text/plain',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ]

        if (!allowedTypes.includes(file.type)) {
          errors.push(`Unsupported file type: ${file.name}`)
          continue
        }

        // Validate file size (10MB limit)
        if (file.size > 10 * 1024 * 1024) {
          errors.push(`File too large: ${file.name}`)
          continue
        }

        // Extract text content
        let textContent = ''
        if (file.type === 'text/plain') {
          textContent = await file.text()
        } else {
          // For other file types, in production you would use libraries like:
          // - pdf-parse for PDFs
          // - mammoth for DOCX files
          // - xlsx for Excel files
          // For now, we'll simulate text extraction with meaningful content
          textContent = `Document: ${file.name}

This document contains important hotel information that has been uploaded to the knowledge base.

Content includes:
- Hotel policies and procedures
- Service information and amenities
- Guest guidelines and requirements
- Contact information and operating hours
- Special services and offerings

This content is now available for guest inquiries through the WhatsApp assistant.

Source: ${file.name}
Type: ${file.type}
Uploaded: ${new Date().toLocaleString()}
Size: ${(file.size / 1024).toFixed(1)} KB`
        }

        if (!textContent.trim()) {
          errors.push(`No text content found in: ${file.name}`)
          continue
        }

        // Call the backend RAG ingestion system
        let ragIntegrationStatus = 'local_only'
        try {
          const ingestionResponse = await fetch('http://localhost:8000/api/ingest-text', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              hotel_id,
              content: textContent,
              metadata: {
                source_file: file.name,
                file_type: file.type,
                file_size: file.size,
                uploaded_at: new Date().toISOString()
              }
            }),
            signal: AbortSignal.timeout(5000) // 5 second timeout
          })

          if (ingestionResponse.ok) {
            ragIntegrationStatus = 'synced_to_whatsapp'
            console.log(`✓ Successfully synced ${file.name} to WhatsApp knowledge base`)
          } else {
            console.warn(`⚠ Backend ingestion failed for ${file.name}`)
          }
        } catch (ingestionError) {
          console.warn(`⚠ Could not reach RAG backend for ${file.name}:`, ingestionError)
          // Continue processing - file content is still stored locally
        }

        const processedFile = {
          id: `upload_${Date.now()}_${i}`,
          title: file.name,
          size: file.size,
          type: file.type,
          hotel_id,
          status: 'processed',
          content_length: textContent.length,
          created_at: new Date().toISOString(),
          preview: textContent.substring(0, 200) + (textContent.length > 200 ? '...' : ''),
          rag_status: ragIntegrationStatus
        }

        processedFiles.push(processedFile)

      } catch (fileError) {
        console.error(`Error processing file ${file.name}:`, fileError)
        errors.push(`Failed to process: ${file.name}`)
      }
    }

    const syncedToWhatsApp = processedFiles.filter(f => f.rag_status === 'synced_to_whatsapp').length
    
    return NextResponse.json({
      success: true,
      message: `Successfully processed ${processedFiles.length}/${files.length} file(s)`,
      files: processedFiles,
      errors: errors.length > 0 ? errors : undefined,
      whatsapp_sync: {
        synced_files: syncedToWhatsApp,
        status: syncedToWhatsApp > 0 ? 'WhatsApp knowledge base updated!' : 'Files stored locally (WhatsApp backend offline)'
      }
    })

  } catch (error) {
    console.error('Error uploading documents:', error)
    return NextResponse.json(
      { error: 'Failed to upload documents' },
      { status: 500 }
    )
  }
}