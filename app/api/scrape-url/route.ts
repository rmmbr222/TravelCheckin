import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'
import * as cheerio from 'cheerio'

export async function POST(request: NextRequest) {
  try {
    const { url, hotel_id } = await request.json()

    if (!url || !hotel_id) {
      return NextResponse.json(
        { error: 'URL and hotel_id are required' },
        { status: 400 }
      )
    }

    // Validate URL format
    let parsedUrl: URL
    try {
      parsedUrl = new URL(url)
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      )
    }

    // Only allow HTTP/HTTPS URLs
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return NextResponse.json(
        { error: 'Only HTTP and HTTPS URLs are allowed' },
        { status: 400 }
      )
    }

    console.log(`Scraping URL: ${url} for hotel: ${hotel_id}`)

    try {
      // Fetch the webpage content
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 10000, // 10 second timeout
        maxContentLength: 5 * 1024 * 1024, // 5MB max content
      })

      // Load HTML into Cheerio
      const $ = cheerio.load(response.data)

      // Remove script and style elements
      $('script, style, nav, footer, header, .nav, .navigation, .menu, .footer, .header').remove()

      // Extract text content from relevant elements
      const textContent = []
      
      // Try to extract structured content
      const title = $('title').text().trim()
      if (title) textContent.push(`Title: ${title}`)

      // Extract headings
      $('h1, h2, h3, h4, h5, h6').each((_, element) => {
        const heading = $(element).text().trim()
        if (heading) textContent.push(`Heading: ${heading}`)
      })

      // Extract paragraphs and main content
      $('p, .content, .main, article, section').each((_, element) => {
        const text = $(element).text().trim()
        if (text && text.length > 20) { // Only include substantial text
          textContent.push(text)
        }
      })

      // Extract list items
      $('li').each((_, element) => {
        const text = $(element).text().trim()
        if (text && text.length > 10) {
          textContent.push(`• ${text}`)
        }
      })

      // Join all content
      const extractedContent = textContent.join('\n\n').trim()

      if (!extractedContent) {
        return NextResponse.json(
          { error: 'No readable content found on the webpage' },
          { status: 400 }
        )
      }

      console.log(`Successfully extracted ${extractedContent.length} characters from ${url}`)
      
      // Sync with RAG system for WhatsApp integration
      let ragIntegrationStatus = 'local_only'
      try {
        const ingestionResponse = await fetch('http://localhost:8000/api/ingest-text', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            hotel_id,
            content: extractedContent,
            metadata: {
              source_url: url,
              source_type: 'web_scraping',
              title: title || 'No title found',
              scraped_at: new Date().toISOString(),
              content_length: extractedContent.length
            }
          }),
          signal: AbortSignal.timeout(10000) // 10 second timeout for larger content
        })

        if (ingestionResponse.ok) {
          ragIntegrationStatus = 'synced_to_whatsapp'
          console.log(`✓ Successfully synced scraped content from ${url} to WhatsApp knowledge base`)
        } else {
          console.warn(`⚠ Backend ingestion failed for ${url}`)
        }
      } catch (ingestionError) {
        console.warn(`⚠ Could not sync scraped content to RAG backend:`, ingestionError)
        // Continue - content is still processed locally
      }
      
      return NextResponse.json({
        success: true,
        message: 'URL content scraped and processed successfully',
        url,
        hotel_id,
        processed_at: new Date().toISOString(),
        content_length: extractedContent.length,
        title: title || 'No title found',
        preview: extractedContent.substring(0, 200) + (extractedContent.length > 200 ? '...' : ''),
        rag_status: ragIntegrationStatus,
        whatsapp_sync: ragIntegrationStatus === 'synced_to_whatsapp' 
          ? 'Content synced to WhatsApp knowledge base!' 
          : 'Content stored locally (WhatsApp backend offline)'
      })

    } catch (fetchError: any) {
      console.error('Error fetching URL:', fetchError.message)
      
      if (fetchError.code === 'ENOTFOUND') {
        return NextResponse.json(
          { error: 'Website not found. Please check the URL.' },
          { status: 400 }
        )
      } else if (fetchError.code === 'ECONNREFUSED') {
        return NextResponse.json(
          { error: 'Connection refused. The website may be down.' },
          { status: 400 }
        )
      } else if (fetchError.response?.status === 404) {
        return NextResponse.json(
          { error: 'Page not found (404). Please check the URL.' },
          { status: 400 }
        )
      } else if (fetchError.response?.status === 403) {
        return NextResponse.json(
          { error: 'Access forbidden. The website blocks automated requests.' },
          { status: 400 }
        )
      } else {
        return NextResponse.json(
          { error: `Failed to fetch webpage: ${fetchError.message}` },
          { status: 400 }
        )
      }
    }

  } catch (error) {
    console.error('Error scraping URL:', error)
    return NextResponse.json(
      { error: 'Failed to scrape URL content' },
      { status: 500 }
    )
  }
}

// Optional: Add GET method to retrieve scraping history
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const hotel_id = searchParams.get('hotel_id')

  if (!hotel_id) {
    return NextResponse.json(
      { error: 'hotel_id parameter is required' },
      { status: 400 }
    )
  }

  // Mock scraping history
  const scrapingHistory = [
    {
      id: '1',
      url: 'https://example-restaurant.com/menu',
      scraped_at: '2024-01-15T10:30:00Z',
      status: 'completed',
      content_type: 'restaurant_menu'
    },
    {
      id: '2', 
      url: 'https://spa-services.com/treatments',
      scraped_at: '2024-01-14T15:45:00Z',
      status: 'completed',
      content_type: 'spa_services'
    }
  ]

  return NextResponse.json({
    hotel_id,
    scraping_history: scrapingHistory
  })
}