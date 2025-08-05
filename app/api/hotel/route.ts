import { NextRequest, NextResponse } from 'next/server'

// Mock hotel data storage - in production, this would use a database
let hotelData = {
  id: 'demo_ibiza',
  name: 'Demo Hotel Ibiza',
  description: 'A beautiful beachfront hotel in the heart of Ibiza',
  checkin_time: '15:00',
  checkout_time: '11:00',
  phone: '+34 971 123 456',
  email: 'info@demohotelibiza.com',
  address: 'Playa d\'en Bossa, 07817 Sant Josep de sa Talaia, Ibiza, Spain'
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const hotel_id = searchParams.get('hotel_id') || 'demo_ibiza'

  // In production, fetch from database
  return NextResponse.json(hotelData)
}

export async function PUT(request: NextRequest) {
  try {
    const updatedData = await request.json()

    // Validate required fields
    if (!updatedData.id) {
      return NextResponse.json(
        { error: 'Hotel ID is required' },
        { status: 400 }
      )
    }

    // In production, you would:
    // 1. Validate the user has permission to update this hotel
    // 2. Sanitize and validate all input data
    // 3. Update the database record
    // 4. Return the updated record

    // For now, update our mock data
    hotelData = { ...hotelData, ...updatedData }

    console.log('Updated hotel data:', hotelData)

    // Sync updated hotel information with RAG system
    let ragIntegrationStatus = 'local_only'
    try {
      const hotelInfoText = `Hotel Information for ${hotelData.name}:

Name: ${hotelData.name}
Description: ${hotelData.description}
Check-in Time: ${hotelData.checkin_time}
Check-out Time: ${hotelData.checkout_time}
Phone: ${hotelData.phone}
Email: ${hotelData.email}
Address: ${hotelData.address}

This is the official hotel information that guests can ask about through WhatsApp.
Last updated: ${new Date().toLocaleString()}`

      const ingestionResponse = await fetch('http://localhost:8000/api/ingest-text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hotel_id: hotelData.id,
          content: hotelInfoText,
          metadata: {
            source_type: 'hotel_information',
            updated_at: new Date().toISOString(),
            fields_updated: Object.keys(updatedData)
          }
        }),
        signal: AbortSignal.timeout(5000)
      })

      if (ingestionResponse.ok) {
        ragIntegrationStatus = 'synced_to_whatsapp'
        console.log(`✓ Successfully synced hotel information to WhatsApp knowledge base`)
      } else {
        console.warn(`⚠ Backend sync failed for hotel information`)
      }
    } catch (ingestionError) {
      console.warn(`⚠ Could not sync hotel information to RAG backend:`, ingestionError)
    }

    return NextResponse.json({
      success: true,
      message: 'Hotel information updated successfully',
      data: hotelData,
      whatsapp_sync: ragIntegrationStatus === 'synced_to_whatsapp' 
        ? 'Hotel information synced to WhatsApp!' 
        : 'Hotel information saved locally (WhatsApp backend offline)'
    })

  } catch (error) {
    console.error('Error updating hotel data:', error)
    return NextResponse.json(
      { error: 'Failed to update hotel information' },
      { status: 500 }
    )
  }
}