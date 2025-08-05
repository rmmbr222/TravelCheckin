'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { 
  Hotel, 
  Upload, 
  Link2,
  MapPin, 
  AlertTriangle, 
  Users,
  FileText,
  Settings,
  LogOut,
  Loader2,
  Crown,
  TrendingUp,
  MessageSquare,
  Globe,
  CheckCircle,
  XCircle,
  Clock,
  Star,
  Activity,
  Palette,
  Image,
  Type,
  Download
} from 'lucide-react'
import EnhancedDropzone from '../components/EnhancedDropzone'
import { applyBrandTheme, loadBrandTheme, BrandTheme } from '../utils/theme'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface HotelData {
  id: string
  name: string
  description: string
  checkin_time: string
  checkout_time: string
  phone: string
  email: string
  address: string
}

interface Document {
  id: string
  title: string
  content: string
  created_at: string
}

interface UploadStatus {
  loading: boolean
  message: string
  type: 'success' | 'error' | 'info'
}

interface UrlScrapingStatus {
  loading: boolean
  message: string
  type: 'success' | 'error' | 'info'
}

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [hotelData, setHotelData] = useState<HotelData | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>({ loading: false, message: '', type: 'info' })
  const [urlScrapingStatus, setUrlScrapingStatus] = useState<UrlScrapingStatus>({ loading: false, message: '', type: 'info' })
  const [scrapingUrl, setScrapingUrl] = useState('')
  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'scraping' | 'branding' | 'analytics'>('overview')
  const [editMode, setEditMode] = useState(false)
  const [stats, setStats] = useState({
    totalQueries: 247,
    avgResponseTime: '1.2s',
    satisfactionRate: 94,
    activeUsers: 23
  })
  const [brandAnalysisUrl, setBrandAnalysisUrl] = useState('')
  const [brandAnalysisStatus, setBrandAnalysisStatus] = useState<UploadStatus>({ loading: false, message: '', type: 'info' })
  const [brandData, setBrandData] = useState<any>(null)
  const [appliedTheme, setAppliedTheme] = useState({
    primaryColor: '#3B82F6',
    secondaryColor: '#6B7280',
    accentColor: '#10B981',
    logoUrl: '',
    backgroundImage: ''
  })
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push('/')
          return
        }
        setUser(user)
        await loadHotelData()
        await loadDocuments()
        
        // Load saved brand theme
        const savedTheme = loadBrandTheme()
        if (savedTheme) {
          setAppliedTheme({
            primaryColor: savedTheme.primaryColor,
            secondaryColor: savedTheme.secondaryColor,
            accentColor: savedTheme.accentColor,
            logoUrl: savedTheme.logoUrl || '',
            backgroundImage: savedTheme.backgroundImage || ''
          })
        }
      } catch (error) {
        router.push('/')
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [router])

  const loadHotelData = async () => {
    // Check if we have saved hotel data in localStorage first
    const savedHotelData = localStorage.getItem('hotelData')
    if (savedHotelData) {
      try {
        const parsedData = JSON.parse(savedHotelData)
        setHotelData(parsedData)
        return
      } catch (error) {
        console.warn('Failed to parse saved hotel data:', error)
      }
    }

    // Fall back to demo data if no saved data exists
    setHotelData({
      id: 'demo_ibiza',
      name: 'Demo Hotel Ibiza',
      description: 'A beautiful beachfront hotel in the heart of Ibiza',
      checkin_time: '15:00',
      checkout_time: '11:00',
      phone: '+34 971 123 456',
      email: 'info@demohotelibiza.com',
      address: 'Playa d\'en Bossa, 07817 Sant Josep de sa Talaia, Ibiza, Spain'
    })
  }

  const loadDocuments = async () => {
    try {
      const response = await fetch('/api/documents')
      if (response.ok) {
        const docs = await response.json()
        setDocuments(docs)
      }
    } catch (error) {
      console.error('Failed to load documents:', error)
    }
  }

  const handleFileUpload = async (files: File[]) => {
    if (!files || files.length === 0) return

    const formData = new FormData()
    files.forEach(file => {
      formData.append('files', file)
    })
    formData.append('hotel_id', 'demo_ibiza')

    const response = await fetch('/api/documents', {
      method: 'POST',
      body: formData
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Upload failed')
    }

    // Reload documents after successful upload
    await loadDocuments()
    
    return response.json()
  }

  const saveHotelData = async () => {
    if (!hotelData) return

    setUploadStatus({ loading: true, message: 'Saving hotel information...', type: 'info' })

    try {
      const response = await fetch('/api/hotel', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hotelData)
      })

      if (response.ok) {
        setEditMode(false)
        setUploadStatus({ loading: false, message: 'Hotel information updated successfully!', type: 'success' })
        
        // Save to localStorage to persist the changes
        localStorage.setItem('hotelData', JSON.stringify(hotelData))
        
        // Clear the success message after 3 seconds
        setTimeout(() => {
          setUploadStatus({ loading: false, message: '', type: 'info' })
        }, 3000)
      } else {
        const errorData = await response.json()
        setUploadStatus({ 
          loading: false, 
          message: errorData.error || 'Failed to update hotel information', 
          type: 'error' 
        })
      }
    } catch (error) {
      setUploadStatus({ 
        loading: false, 
        message: 'Network error: Could not save changes', 
        type: 'error' 
      })
    }
  }

  const handleUrlScraping = async () => {
    if (!scrapingUrl.trim()) return

    setUrlScrapingStatus({ loading: true, message: 'Scraping URL content...', type: 'info' })

    try {
      const response = await fetch('/api/scrape-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: scrapingUrl, hotel_id: 'demo_ibiza' })
      })

      if (response.ok) {
        const result = await response.json()
        setUrlScrapingStatus({ 
          loading: false, 
          message: `Successfully scraped and processed content from ${scrapingUrl}`, 
          type: 'success' 
        })
        setScrapingUrl('')
        await loadDocuments()
      } else {
        setUrlScrapingStatus({ loading: false, message: 'Failed to scrape URL', type: 'error' })
      }
    } catch (error) {
      setUrlScrapingStatus({ loading: false, message: 'URL scraping failed', type: 'error' })
    }
  }

  const handleBrandAnalysis = async () => {
    if (!brandAnalysisUrl.trim()) return

    setBrandAnalysisStatus({ loading: true, message: 'Analyzing your website brand...', type: 'info' })

    try {
      const response = await fetch('/api/analyze-brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          website_url: brandAnalysisUrl, 
          hotel_id: 'demo_ibiza' 
        })
      })

      if (response.ok) {
        const result = await response.json()
        setBrandData(result.brand_analysis)
        
        // Auto-apply extracted branding
        const colors = result.brand_analysis.brand_colors
        const assets = result.brand_analysis.assets
        
        setAppliedTheme({
          primaryColor: colors.primary,
          secondaryColor: colors.secondary,
          accentColor: colors.accent,
          logoUrl: assets.logo_url,
          backgroundImage: assets.hero_image_url
        })

        // Update hotel data with extracted information
        const hotelInfo = result.brand_analysis.hotel_info
        if (hotelInfo.name || hotelInfo.description || hotelInfo.phone || hotelInfo.email || hotelInfo.address) {
          const updatedHotelData = hotelData ? {
            ...hotelData,
            name: hotelInfo.name || hotelData.name,
            description: hotelInfo.description || hotelData.description,
            phone: hotelInfo.phone || hotelData.phone,
            email: hotelInfo.email || hotelData.email,
            address: hotelInfo.address || hotelData.address
          } : null

          if (updatedHotelData) {
            setHotelData(updatedHotelData)
            // Save updated hotel data to localStorage
            localStorage.setItem('hotelData', JSON.stringify(updatedHotelData))
          }
        }

        setBrandAnalysisStatus({ 
          loading: false, 
          message: `Successfully extracted brand information from ${brandAnalysisUrl}`, 
          type: 'success' 
        })
        setBrandAnalysisUrl('')
      } else {
        const errorData = await response.json()
        setBrandAnalysisStatus({ 
          loading: false, 
          message: errorData.error || 'Failed to analyze website brand', 
          type: 'error' 
        })
      }
    } catch (error) {
      setBrandAnalysisStatus({ 
        loading: false, 
        message: 'Brand analysis failed', 
        type: 'error' 
      })
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Queries</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalQueries}</p>
                  </div>
                  <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <MessageSquare className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="inline-flex items-center text-sm text-green-600">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    +12% from last month
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Response Time</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.avgResponseTime}</p>
                  </div>
                  <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Clock className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="inline-flex items-center text-sm text-green-600">
                    <Activity className="h-4 w-4 mr-1" />
                    Optimal performance
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Satisfaction Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.satisfactionRate}%</p>
                  </div>
                  <div className="h-12 w-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Star className="h-6 w-6 text-yellow-600" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="inline-flex items-center text-sm text-green-600">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    +3% this week
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Active Users</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.activeUsers}</p>
                  </div>
                  <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Users className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="inline-flex items-center text-sm text-blue-600">
                    <Users className="h-4 w-4 mr-1" />
                    Currently online
                  </span>
                </div>
              </div>
            </div>

            {/* Hotel Information */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                  <Hotel className="h-6 w-6 mr-3 text-blue-600" />
                  Hotel Information
                </h2>
                <div className="flex items-center space-x-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-green-800 bg-green-100">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Active
                  </span>
                  {!editMode ? (
                    <button
                      onClick={() => setEditMode(true)}
                      className="px-4 py-2 text-sm btn-primary"
                    >
                      Edit
                    </button>
                  ) : (
                    <div className="flex space-x-2">
                      <button
                        onClick={saveHotelData}
                        className="px-4 py-2 text-sm brand-accent text-white rounded-lg hover:opacity-90 transition-all"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditMode(false)}
                        className="px-4 py-2 text-sm bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-500">Hotel ID</label>
                  <p className="text-lg font-mono bg-gray-50 px-3 py-2 rounded-lg">{hotelData?.id}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-500">Hotel Name</label>
                  {editMode ? (
                    <input
                      type="text"
                      value={hotelData?.name || ''}
                      onChange={(e) => setHotelData(prev => prev ? { ...prev, name: e.target.value } : null)}
                      className="text-lg font-semibold text-gray-900 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  ) : (
                    <p className="text-lg font-semibold text-gray-900">{hotelData?.name}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-500">Check-in Time</label>
                  {editMode ? (
                    <input
                      type="time"
                      value={hotelData?.checkin_time || ''}
                      onChange={(e) => setHotelData(prev => prev ? { ...prev, checkin_time: e.target.value } : null)}
                      className="text-lg text-gray-900 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  ) : (
                    <p className="text-lg text-gray-900">{hotelData?.checkin_time}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-500">Check-out Time</label>
                  {editMode ? (
                    <input
                      type="time"
                      value={hotelData?.checkout_time || ''}
                      onChange={(e) => setHotelData(prev => prev ? { ...prev, checkout_time: e.target.value } : null)}
                      className="text-lg text-gray-900 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  ) : (
                    <p className="text-lg text-gray-900">{hotelData?.checkout_time}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-500">Phone</label>
                  {editMode ? (
                    <input
                      type="tel"
                      value={hotelData?.phone || ''}
                      onChange={(e) => setHotelData(prev => prev ? { ...prev, phone: e.target.value } : null)}
                      className="text-lg text-gray-900 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  ) : (
                    <p className="text-lg text-gray-900">{hotelData?.phone}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-500">Email</label>
                  {editMode ? (
                    <input
                      type="email"
                      value={hotelData?.email || ''}
                      onChange={(e) => setHotelData(prev => prev ? { ...prev, email: e.target.value } : null)}
                      className="text-lg text-gray-900 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  ) : (
                    <p className="text-lg text-gray-900">{hotelData?.email}</p>
                  )}
                </div>
              </div>
              
              {editMode && (
                <div className="mt-6 space-y-4">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-500">Description</label>
                    <textarea
                      value={hotelData?.description || ''}
                      onChange={(e) => setHotelData(prev => prev ? { ...prev, description: e.target.value } : null)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Brief description of your hotel..."
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-500">Address</label>
                    <textarea
                      value={hotelData?.address || ''}
                      onChange={(e) => setHotelData(prev => prev ? { ...prev, address: e.target.value } : null)}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Full hotel address..."
                    />
                  </div>
                </div>
              )}

              {/* Status Message */}
              {uploadStatus.message && (
                <div className={`mt-4 p-4 rounded-lg flex items-center ${
                  uploadStatus.type === 'success' ? 'bg-green-50 text-green-800' :
                  uploadStatus.type === 'error' ? 'bg-red-50 text-red-800' :
                  'bg-blue-50 text-blue-800'
                }`}>
                  {uploadStatus.loading ? (
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  ) : uploadStatus.type === 'success' ? (
                    <CheckCircle className="h-5 w-5 mr-2" />
                  ) : uploadStatus.type === 'error' ? (
                    <XCircle className="h-5 w-5 mr-2" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 mr-2" />
                  )}
                  {uploadStatus.message}
                </div>
              )}
            </div>
          </div>
        )

      case 'documents':
        return (
          <div className="space-y-8">
            {/* Document Upload */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Upload className="h-6 w-6 mr-3 text-blue-600" />
                Upload Hotel Documents
              </h2>
              <p className="text-gray-600 mb-6">
                Upload hotel documents like menus, policies, FAQs, and guides. These will be processed and added to your AI assistant's knowledge base.
              </p>
              
              <EnhancedDropzone
                onUpload={handleFileUpload}
                maxFiles={10}
                maxSize={10 * 1024 * 1024}
                acceptedTypes={[
                  'application/pdf',
                  'text/plain',
                  'application/msword',
                  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                  'application/vnd.ms-excel',
                  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                ]}
              />
            </div>

            {/* Documents List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <FileText className="h-5 w-5 mr-2 text-gray-600" />
                Uploaded Documents ({documents.length})
              </h3>
              
              {documents.length > 0 ? (
                <div className="space-y-3">
                  {documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-center space-x-3">
                        <FileText className="h-5 w-5 text-blue-600" />
                        <div>
                          <p className="font-medium text-gray-900">{doc.title}</p>
                          <p className="text-sm text-gray-500">
                            Uploaded {new Date(doc.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm text-green-600 bg-green-100 px-2 py-1 rounded-full">
                        Processed
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500">No documents uploaded yet</p>
                  <p className="text-sm text-gray-400 mt-2">Upload documents using the dropzone above</p>
                </div>
              )}
            </div>
          </div>
        )

      case 'scraping':
        return (
          <div className="space-y-8">
            {/* URL Scraping */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Globe className="h-6 w-6 mr-3 text-blue-600" />
                URL Content Scraping
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Website URL
                  </label>
                  <div className="flex space-x-3">
                    <input
                      type="url"
                      value={scrapingUrl}
                      onChange={(e) => setScrapingUrl(e.target.value)}
                      placeholder="https://example.com/menu"
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      onClick={handleUrlScraping}
                      disabled={urlScrapingStatus.loading || !scrapingUrl.trim()}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                    >
                      {urlScrapingStatus.loading ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin mr-2" />
                          Scraping...
                        </>
                      ) : (
                        <>
                          <Link2 className="h-5 w-5 mr-2" />
                          Scrape URL
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">How it works:</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Enter a URL to scrape content from (restaurant menus, spa services, etc.)</li>
                    <li>• The system will extract and process the text content</li>
                    <li>• Content will be added to your knowledge base for guest queries</li>
                  </ul>
                </div>

                {urlScrapingStatus.message && (
                  <div className={`p-4 rounded-lg flex items-center ${
                    urlScrapingStatus.type === 'success' ? 'bg-green-50 text-green-800' :
                    urlScrapingStatus.type === 'error' ? 'bg-red-50 text-red-800' :
                    'bg-blue-50 text-blue-800'
                  }`}>
                    {urlScrapingStatus.loading ? (
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    ) : urlScrapingStatus.type === 'success' ? (
                      <CheckCircle className="h-5 w-5 mr-2" />
                    ) : urlScrapingStatus.type === 'error' ? (
                      <XCircle className="h-5 w-5 mr-2" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 mr-2" />
                    )}
                    {urlScrapingStatus.message}
                  </div>
                )}
              </div>
            </div>
          </div>
        )

      case 'branding':
        return (
          <div className="space-y-8">
            {/* Website Brand Analysis */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Palette className="h-6 w-6 mr-3 text-blue-600" />
                Automatic Brand Setup
              </h2>
              <p className="text-gray-600 mb-6">
                Enter your hotel's website URL to automatically extract brand colors, fonts, logo, and hotel information.
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Hotel Website URL
                  </label>
                  <div className="flex space-x-3">
                    <input
                      type="url"
                      value={brandAnalysisUrl}
                      onChange={(e) => setBrandAnalysisUrl(e.target.value)}
                      placeholder="https://your-hotel-website.com"
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      onClick={handleBrandAnalysis}
                      disabled={brandAnalysisStatus.loading || !brandAnalysisUrl.trim()}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                    >
                      {brandAnalysisStatus.loading ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin mr-2" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Palette className="h-5 w-5 mr-2" />
                          Analyze Brand
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">What we'll extract:</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Hotel name, description, and contact information</li>
                    <li>• Brand colors (primary, secondary, accent)</li>
                    <li>• Typography and font preferences</li>
                    <li>• Logo and hero images</li>
                    <li>• Social media links</li>
                  </ul>
                </div>

                {brandAnalysisStatus.message && (
                  <div className={`p-4 rounded-lg flex items-center ${
                    brandAnalysisStatus.type === 'success' ? 'bg-green-50 text-green-800' :
                    brandAnalysisStatus.type === 'error' ? 'bg-red-50 text-red-800' :
                    'bg-blue-50 text-blue-800'
                  }`}>
                    {brandAnalysisStatus.loading ? (
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    ) : brandAnalysisStatus.type === 'success' ? (
                      <CheckCircle className="h-5 w-5 mr-2" />
                    ) : brandAnalysisStatus.type === 'error' ? (
                      <XCircle className="h-5 w-5 mr-2" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 mr-2" />
                    )}
                    {brandAnalysisStatus.message}
                  </div>
                )}
              </div>
            </div>

            {/* Brand Preview */}
            {brandData && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
                  <Image className="h-5 w-5 mr-2 text-gray-600" />
                  Extracted Brand Elements
                </h3>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Colors */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-4 flex items-center">
                      <Palette className="h-4 w-4 mr-2" />
                      Brand Colors
                    </h4>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-8 h-8 rounded-lg border border-gray-200"
                          style={{ backgroundColor: brandData.brand_colors.primary }}
                        ></div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Primary</p>
                          <p className="text-xs text-gray-500">{brandData.brand_colors.primary}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-8 h-8 rounded-lg border border-gray-200"
                          style={{ backgroundColor: brandData.brand_colors.secondary }}
                        ></div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Secondary</p>
                          <p className="text-xs text-gray-500">{brandData.brand_colors.secondary}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-8 h-8 rounded-lg border border-gray-200"
                          style={{ backgroundColor: brandData.brand_colors.accent }}
                        ></div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Accent</p>
                          <p className="text-xs text-gray-500">{brandData.brand_colors.accent}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Assets */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-4 flex items-center">
                      <Image className="h-4 w-4 mr-2" />
                      Brand Assets
                    </h4>
                    <div className="space-y-4">
                      {brandData.assets.logo_url && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Logo</p>
                          <img 
                            src={brandData.assets.logo_url} 
                            alt="Hotel Logo" 
                            className="h-12 object-contain border border-gray-200 rounded p-2"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none'
                            }}
                          />
                        </div>
                      )}
                      {brandData.assets.hero_image_url && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Hero Image</p>
                          <img 
                            src={brandData.assets.hero_image_url} 
                            alt="Hero Image" 
                            className="h-20 w-32 object-cover border border-gray-200 rounded"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none'
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Typography */}
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-4 flex items-center">
                    <Type className="h-4 w-4 mr-2" />
                    Typography
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Primary Font</p>
                      <p className="text-gray-900" style={{ fontFamily: brandData.typography.primary_font }}>
                        {brandData.typography.primary_font}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">Secondary Font</p>
                      <p className="text-gray-900" style={{ fontFamily: brandData.typography.secondary_font }}>
                        {brandData.typography.secondary_font}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Apply Theme Button */}
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => {
                      if (brandData) {
                        const theme: BrandTheme = {
                          primaryColor: brandData.brand_colors.primary,
                          secondaryColor: brandData.brand_colors.secondary,
                          accentColor: brandData.brand_colors.accent,
                          backgroundColor: brandData.brand_colors.background,
                          textColor: brandData.brand_colors.text,
                          logoUrl: brandData.assets.logo_url,
                          backgroundImage: brandData.assets.hero_image_url,
                          primaryFont: brandData.typography.primary_font,
                          secondaryFont: brandData.typography.secondary_font
                        }
                        
                        // Apply the theme to the dashboard
                        applyBrandTheme(theme)
                        
                        // Update local state
                        setAppliedTheme({
                          primaryColor: theme.primaryColor,
                          secondaryColor: theme.secondaryColor,
                          accentColor: theme.accentColor,
                          logoUrl: theme.logoUrl || '',
                          backgroundImage: theme.backgroundImage || ''
                        })
                        
                        setBrandAnalysisStatus({
                          loading: false,
                          message: 'Brand theme applied successfully! Dashboard is now using your brand colors and fonts.',
                          type: 'success'
                        })
                      }
                    }}
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all flex items-center justify-center"
                  >
                    <Download className="h-5 w-5 mr-2" />
                    Apply Brand Theme to Dashboard
                  </button>
                </div>
              </div>
            )}
          </div>
        )

      case 'analytics':
        return (
          <div className="space-y-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <TrendingUp className="h-6 w-6 mr-3 text-blue-600" />
                Analytics Dashboard
              </h2>
              <div className="text-center py-12">
                <TrendingUp className="mx-auto h-16 w-16 text-gray-400 mb-4" />
                <p className="text-gray-500 text-lg">Analytics features coming soon</p>
                <p className="text-gray-400 text-sm mt-2">Track guest interactions, popular queries, and system performance</p>
              </div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Modern Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              {appliedTheme.logoUrl ? (
                <img 
                  src={appliedTheme.logoUrl} 
                  alt="Hotel Logo" 
                  className="h-10 w-auto object-contain"
                  onError={(e) => {
                    // Fallback to default icon if logo fails to load
                    (e.target as HTMLImageElement).style.display = 'none'
                    const fallback = document.createElement('div')
                    fallback.className = 'h-10 w-10 brand-gradient rounded-xl flex items-center justify-center shadow-lg'
                    fallback.innerHTML = '<svg class="h-6 w-6 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M21 20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.49a1 1 0 01.684-.948l8-2.75a1 1 0 01.632 0l8 2.75A1 1 0 0121 9.49V20z"/></svg>'
                    e.target?.parentNode?.replaceChild(fallback, e.target)
                  }}
                />
              ) : (
                <div className="h-10 w-10 brand-gradient rounded-xl flex items-center justify-center shadow-lg">
                  <Hotel className="h-6 w-6 text-white" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold brand-text-primary brand-font-primary">
                  CheckIn Dashboard
                </h1>
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <Settings className="h-5 w-5" />
              </button>
              <button 
                onClick={handleSignOut}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Modern Tab Navigation */}
        <div className="mb-8">
          <nav className="flex space-x-1 bg-white/60 backdrop-blur-sm p-1 rounded-xl border border-gray-200/50">
            {[
              { id: 'overview', label: 'Overview', icon: Activity },
              { id: 'documents', label: 'Documents', icon: FileText },
              { id: 'scraping', label: 'URL Scraping', icon: Globe },
              { id: 'branding', label: 'Brand Setup', icon: Palette },
              { id: 'analytics', label: 'Analytics', icon: TrendingUp }
            ].map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-white brand-text-primary shadow-sm'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Tab Content */}
        {renderTabContent()}
      </div>
    </div>
  )
}