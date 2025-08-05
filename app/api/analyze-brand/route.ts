import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'
import * as cheerio from 'cheerio'
import sharp from 'sharp'

interface BrandAnalysis {
  hotel_info: {
    name: string
    description: string
    phone: string
    email: string
    address: string
  }
  brand_colors: {
    primary: string
    secondary: string
    accent: string
    background: string
    text: string
  }
  typography: {
    primary_font: string
    secondary_font: string
  }
  assets: {
    logo_url: string
    hero_image_url: string
    favicon_url: string
    additional_images: string[]
  }
  social_media: {
    facebook?: string
    instagram?: string
    twitter?: string
    linkedin?: string
  }
}

export async function POST(request: NextRequest) {
  try {
    const { website_url, hotel_id } = await request.json()

    if (!website_url || !hotel_id) {
      return NextResponse.json(
        { error: 'Website URL and hotel_id are required' },
        { status: 400 }
      )
    }

    // Validate URL format
    let parsedUrl: URL
    try {
      parsedUrl = new URL(website_url)
    } catch {
      return NextResponse.json(
        { error: 'Invalid website URL format' },
        { status: 400 }
      )
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return NextResponse.json(
        { error: 'Only HTTP and HTTPS URLs are allowed' },
        { status: 400 }
      )
    }

    console.log(`🎨 Analyzing brand for: ${website_url}`)

    try {
      // Fetch the website
      const response = await axios.get(website_url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 10000,
        maxContentLength: 10 * 1024 * 1024, // 10MB max
      })

      const $ = cheerio.load(response.data)
      const baseUrl = `${parsedUrl.protocol}//${parsedUrl.host}`

      // Extract hotel information
      const hotel_info = extractHotelInfo($, baseUrl)
      
      // Extract brand colors from CSS and inline styles
      const brand_colors = await extractBrandColors($, baseUrl)
      
      // Extract typography information
      const typography = extractTypography($)
      
      // Extract brand assets (logo, images, etc.)
      const assets = await extractBrandAssets($, baseUrl)
      
      // Extract social media links
      const social_media = extractSocialMedia($)

      const brandAnalysis: BrandAnalysis = {
        hotel_info,
        brand_colors,
        typography,
        assets,
        social_media
      }

      console.log(`✅ Brand analysis completed for ${hotel_info.name || 'Unknown Hotel'}`)

      return NextResponse.json({
        success: true,
        message: 'Brand analysis completed successfully',
        website_url,
        hotel_id,
        analyzed_at: new Date().toISOString(),
        brand_analysis: brandAnalysis
      })

    } catch (fetchError: any) {
      console.error('Error fetching website:', fetchError.message)
      
      return NextResponse.json(
        { error: `Failed to analyze website: ${fetchError.message}` },
        { status: 400 }
      )
    }

  } catch (error) {
    console.error('Error in brand analysis:', error)
    return NextResponse.json(
      { error: 'Failed to analyze brand' },
      { status: 500 }
    )
  }
}

function extractHotelInfo($: cheerio.CheerioAPI, baseUrl: string) {
  // Extract hotel name
  let name = $('title').text().trim()
  if (!name) {
    name = $('h1').first().text().trim()
  }
  if (!name) {
    name = $('.hotel-name, .brand-name, .logo-text').first().text().trim()
  }

  // Extract description
  let description = $('meta[name="description"]').attr('content') || ''
  if (!description) {
    description = $('.hero-text, .about-text, .description').first().text().trim()
  }

  // Extract contact information
  const phone = extractContactInfo($, ['tel:', 'phone', 'call']) || ''
  const email = extractContactInfo($, ['mailto:', 'email', 'contact']) || ''
  
  // Extract address
  let address = $('.address, .location, .contact-address').first().text().trim()
  if (!address) {
    // Look for structured data
    address = $('[itemprop="address"]').text().trim() || ''
  }

  return {
    name: cleanText(name),
    description: cleanText(description),
    phone: cleanPhoneNumber(cleanText(phone)),
    email: cleanEmail(cleanText(email)),
    address: cleanText(address)
  }
}

async function extractBrandColors($: cheerio.CheerioAPI, baseUrl: string) {
  const colors = {
    primary: '#3B82F6', // Default blue
    secondary: '#6B7280', // Default gray
    accent: '#10B981', // Default green
    background: '#FFFFFF', // Default white
    text: '#1F2937' // Default dark gray
  }

  try {
    // Extract CSS custom properties (CSS variables)
    const styleElements = $('style, link[rel="stylesheet"]')
    let cssContent = ''

    styleElements.each((_, element) => {
      if (element.tagName === 'style') {
        cssContent += $(element).html() || ''
      }
    })

    // Look for CSS custom properties
    const cssVariableMatches = cssContent.match(/--[\w-]+:\s*#[0-9a-fA-F]{6}/g) || []
    const extractedColors: string[] = []

    cssVariableMatches.forEach((match: string) => {
      const colorMatch = match.match(/#[0-9a-fA-F]{6}/)
      if (colorMatch) {
        extractedColors.push(colorMatch[0])
      }
    })

    // Look for common color patterns in style attributes
    $('[style*="color"], [style*="background"]').each((_, element) => {
      const styleAttr = $(element).attr('style') || ''
      const colorMatches = styleAttr.match(/#[0-9a-fA-F]{6}/g) || []
      extractedColors.push(...colorMatches)
    })

    // Remove duplicates and assign to color roles
    const uniqueColors = Array.from(new Set(extractedColors))
    
    if (uniqueColors.length > 0) {
      colors.primary = uniqueColors[0]
    }
    if (uniqueColors.length > 1) {
      colors.secondary = uniqueColors[1]
    }
    if (uniqueColors.length > 2) {
      colors.accent = uniqueColors[2]
    }

    console.log(`🎨 Extracted ${uniqueColors.length} brand colors`)

  } catch (error) {
    console.warn('Color extraction failed, using defaults')
  }

  return colors
}

function extractTypography($: cheerio.CheerioAPI) {
  const typography = {
    primary_font: 'Inter, system-ui, sans-serif', // Default
    secondary_font: 'Inter, system-ui, sans-serif' // Default
  }

  try {
    // Look for Google Fonts imports
    const fontLinks = $('link[href*="fonts.googleapis.com"]')
    const fontFamilies: string[] = []

    fontLinks.each((_, element) => {
      const href = $(element).attr('href') || ''
      const familyMatch = href.match(/family=([^&:]+)/)
      if (familyMatch) {
        const fontName = decodeURIComponent(familyMatch[1]).replace(/\+/g, ' ')
        fontFamilies.push(fontName)
      }
    })

    // Look for font-family in inline styles
    $('[style*="font-family"]').each((_, element) => {
      const styleAttr = $(element).attr('style') || ''
      const fontMatch = styleAttr.match(/font-family:\s*([^;]+)/)
      if (fontMatch) {
        fontFamilies.push(fontMatch[1].replace(/['"]/g, '').trim())
      }
    })

    if (fontFamilies.length > 0) {
      typography.primary_font = fontFamilies[0]
    }
    if (fontFamilies.length > 1) {
      typography.secondary_font = fontFamilies[1]
    }

    console.log(`🔤 Extracted typography: ${fontFamilies.length} fonts`)

  } catch (error) {
    console.warn('Typography extraction failed, using defaults')
  }

  return typography
}

async function extractBrandAssets($: cheerio.CheerioAPI, baseUrl: string) {
  const assets = {
    logo_url: '',
    hero_image_url: '',
    favicon_url: '',
    additional_images: [] as string[]
  }

  try {
    // Extract logo
    const logoSelectors = [
      'img[alt*="logo" i]',
      'img[src*="logo" i]',
      'img[class*="logo" i]',
      '.logo img',
      '.brand img',
      'header img:first-child'
    ]

    for (const selector of logoSelectors) {
      const logoElement = $(selector).first()
      if (logoElement.length) {
        const src = logoElement.attr('src')
        if (src) {
          assets.logo_url = resolveUrl(src, baseUrl)
          break
        }
      }
    }

    // Extract hero/banner image
    const heroSelectors = [
      '.hero img',
      '.banner img',
      '.hero-image',
      '.main-image',
      'img[class*="hero" i]',
      'img[class*="banner" i]'
    ]

    for (const selector of heroSelectors) {
      const heroElement = $(selector).first()
      if (heroElement.length) {
        const src = heroElement.attr('src')
        if (src) {
          assets.hero_image_url = resolveUrl(src, baseUrl)
          break
        }
      }
    }

    // Extract favicon
    const faviconElement = $('link[rel*="icon"]').first()
    if (faviconElement.length) {
      const href = faviconElement.attr('href')
      if (href) {
        assets.favicon_url = resolveUrl(href, baseUrl)
      }
    }

    // Extract additional images (limit to first 5)
    const allImages = $('img').slice(0, 10)
    allImages.each((_, element) => {
      const src = $(element).attr('src')
      if (src && assets.additional_images.length < 5) {
        const fullUrl = resolveUrl(src, baseUrl)
        if (!assets.additional_images.includes(fullUrl) && 
            fullUrl !== assets.logo_url && 
            fullUrl !== assets.hero_image_url) {
          assets.additional_images.push(fullUrl)
        }
      }
    })

    console.log(`🖼️ Extracted brand assets: logo, hero, favicon, ${assets.additional_images.length} additional images`)

  } catch (error) {
    console.warn('Asset extraction failed')
  }

  return assets
}

function extractSocialMedia($: cheerio.CheerioAPI) {
  const social_media: Record<string, string> = {}

  const socialPlatforms = {
    facebook: ['facebook.com', 'fb.com'],
    instagram: ['instagram.com'],
    twitter: ['twitter.com', 'x.com'],
    linkedin: ['linkedin.com']
  }

  $('a[href*="facebook.com"], a[href*="instagram.com"], a[href*="twitter.com"], a[href*="linkedin.com"], a[href*="x.com"]').each((_, element) => {
    const href = $(element).attr('href') || ''
    
    for (const [platform, domains] of Object.entries(socialPlatforms)) {
      if (domains.some(domain => href.includes(domain))) {
        social_media[platform] = href
        break
      }
    }
  })

  return social_media
}

function extractContactInfo($: cheerio.CheerioAPI, patterns: string[]): string {
  let contact = ''

  // Look in links first
  for (const pattern of patterns) {
    const element = $(`a[href*="${pattern}"]`).first()
    if (element.length) {
      if (pattern.includes(':')) {
        // For tel: and mailto: links, try to get clean contact info
        const href = element.attr('href') || ''
        if (pattern === 'tel:') {
          // Extract just the phone number, removing tel: and any extra parameters
          contact = href.replace(/^tel:/, '').split('?')[0].split('#')[0].trim()
          // Clean up common phone number formatting
          contact = contact.replace(/[^\d\s\-\+\(\)\.]/g, '')
        } else if (pattern === 'mailto:') {
          // Extract just the email, removing mailto: and any extra parameters
          contact = href.replace(/^mailto:/, '').split('?')[0].split('#')[0].trim()
        } else {
          contact = href.replace(pattern, '').trim()
        }
      } else {
        // For text-based patterns, get the element text
        contact = element.text().trim()
      }
      if (contact) break
    }
  }

  // Look in text content if no links found (but avoid script tags and other problematic elements)
  if (!contact) {
    for (const pattern of patterns) {
      if (!pattern.includes(':')) {
        // Look in specific elements that are likely to contain contact info, excluding scripts
        const contactSelectors = [
          '.contact', '.contact-info', '.phone', '.telephone', '.call',
          '.footer', '.header', 'address', '.address',
          'p', 'div', 'span', 'li'
        ]
        
        for (const selector of contactSelectors) {
          const elements = $(selector).not('script, style, noscript')
          elements.each((_, element) => {
            const text = $(element).text().trim()
            if (text.toLowerCase().includes(pattern.toLowerCase()) && text.length < 200) { // Reasonable length limit
              // Try to extract phone/email from the text
              if (pattern === 'phone' || pattern === 'call') {
                // Look for phone number patterns in the text
                const phoneMatch = text.match(/[\+]?[1-9]?[\s\-\.]?\(?[0-9]{3}\)?[\s\-\.]?[0-9]{3}[\s\-\.]?[0-9]{4}/g)
                if (phoneMatch) {
                  contact = phoneMatch[0].trim()
                  return false // Break out of each loop
                }
              } else if (pattern === 'email' || pattern === 'contact') {
                // Look for email patterns in the text
                const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)
                if (emailMatch) {
                  contact = emailMatch[0].trim()
                  return false // Break out of each loop
                }
              }
            }
          })
          if (contact) break
        }
        if (contact) break
      }
    }
  }

  return contact
}

function resolveUrl(url: string, baseUrl: string): string {
  try {
    return new URL(url, baseUrl).href
  } catch {
    return url
  }
}

function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim().substring(0, 500) // Limit length
}

function cleanPhoneNumber(phone: string): string {
  if (!phone) return ''
  
  // If it contains obvious JavaScript/code markers, reject immediately
  const codeMarkers = [
    'function', 'var ', 'let ', 'const ', 'window.', 'document.', 
    'addEventListener', 'gform', 'scripts', 'typeof', '=>', '||',
    'CDATA', '<![', ']]>', '{', '}', 'return', '!0', '!1'
  ]
  
  for (const marker of codeMarkers) {
    if (phone.includes(marker)) {
      return ''
    }
  }
  
  // If it's longer than 50 characters, it's probably not a phone number
  if (phone.length > 50) {
    return ''
  }
  
  // Remove any HTML tags
  let cleaned = phone.replace(/<[^>]*>/g, '')
  
  // Extract only phone number characters
  const phoneOnly = cleaned.replace(/[^\d\s\-\+\(\)\.]/g, '').trim()
  
  // Basic validation - should be at least 7 digits and not more than 15
  const digitCount = (phoneOnly.match(/\d/g) || []).length
  if (digitCount < 7 || digitCount > 15) {
    return ''
  }
  
  return phoneOnly
}

function cleanEmail(email: string): string {
  if (!email) return ''
  
  // Remove any HTML tags, JavaScript, or weird characters
  let cleaned = email.replace(/<[^>]*>/g, '').replace(/javascript:/gi, '')
  
  // If it looks like code, return empty
  if (cleaned.includes('function') || cleaned.includes('window.') || cleaned.includes('document.')) {
    return ''
  }
  
  // Basic email validation
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  if (!emailRegex.test(cleaned.trim())) {
    return ''
  }
  
  return cleaned.trim()
}