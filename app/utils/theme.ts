export interface BrandTheme {
  primaryColor: string
  secondaryColor: string
  accentColor: string
  backgroundColor: string
  textColor: string
  logoUrl?: string
  backgroundImage?: string
  primaryFont?: string
  secondaryFont?: string
}

export function applyBrandTheme(theme: BrandTheme) {
  const root = document.documentElement
  
  // Apply CSS custom properties
  root.style.setProperty('--brand-primary', theme.primaryColor)
  root.style.setProperty('--brand-secondary', theme.secondaryColor)
  root.style.setProperty('--brand-accent', theme.accentColor)
  root.style.setProperty('--brand-background', theme.backgroundColor)
  root.style.setProperty('--brand-text', theme.textColor)
  
  // Apply fonts if available
  if (theme.primaryFont) {
    root.style.setProperty('--brand-font-primary', theme.primaryFont)
  }
  if (theme.secondaryFont) {
    root.style.setProperty('--brand-font-secondary', theme.secondaryFont)
  }
  
  // Store theme in localStorage for persistence
  localStorage.setItem('hotelBrandTheme', JSON.stringify(theme))
  
  console.log('✅ Brand theme applied successfully:', theme)
}

export function loadBrandTheme(): BrandTheme | null {
  try {
    const stored = localStorage.getItem('hotelBrandTheme')
    if (stored) {
      const theme = JSON.parse(stored)
      applyBrandTheme(theme)
      return theme
    }
  } catch (error) {
    console.warn('Failed to load brand theme from localStorage:', error)
  }
  return null
}

export function resetBrandTheme() {
  const root = document.documentElement
  
  // Reset to default values
  root.style.setProperty('--brand-primary', '#3B82F6')
  root.style.setProperty('--brand-secondary', '#6B7280')
  root.style.setProperty('--brand-accent', '#10B981')
  root.style.setProperty('--brand-background', '#FFFFFF')
  root.style.setProperty('--brand-text', '#1F2937')
  
  // Remove from localStorage
  localStorage.removeItem('hotelBrandTheme')
  
  console.log('🔄 Brand theme reset to defaults')
}

// Utility function to determine if a color is light or dark
export function isLightColor(color: string): boolean {
  // Convert hex to RGB
  const hex = color.replace('#', '')
  const r = parseInt(hex.substr(0, 2), 16)
  const g = parseInt(hex.substr(2, 2), 16)
  const b = parseInt(hex.substr(4, 2), 16)
  
  // Calculate luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  
  return luminance > 0.5
}

// Generate a complementary color palette
export function generateComplementaryColors(primaryColor: string) {
  // This is a simplified version - in production you'd use a proper color library
  const isLight = isLightColor(primaryColor)
  
  return {
    primaryColor,
    secondaryColor: isLight ? '#6B7280' : '#9CA3AF',
    accentColor: isLight ? '#10B981' : '#34D399',
    backgroundColor: '#FFFFFF',
    textColor: isLight ? '#1F2937' : '#F9FAFB'
  }
}