/**
 * Type definitions for VC Sourcing MVP
 */

export type FundraisingStatus = 'Raising' | 'Possibly' | 'Not raising'
export type SourceItemStatus = 'new' | 'approved' | 'ignored' | 'merged'
export type DigestStatus = 'draft' | 'sent'
export type EvidenceStrength = 'weak' | 'medium' | 'strong'
export type EvidenceType = 'news' | 'blog' | 'founder_post' | 'job_listing' | 'manual_note'
export type InvestorGeoRequirement = 'any' | 'primary' | 'ignore'
export type InvestorGeography = 'US' | 'UK' | 'EU'
export type InvestorType = 'VC' | 'Angel' | 'Corporate'

export interface ThesisFilters {
  stages?: string[]
  sectors?: string[]
  keywords?: {
    include: string[]
    exclude: string[]
  }
  geoFocus?: string[]
  customerFocus?: string
}

export interface CompanyFormData {
  name: string
  website?: string
  oneLiner?: string
  stage: string
  fundraisingStatus?: FundraisingStatus
  linkedinReferences?: LinkedInReferenceInput[]
  tags?: string[]
  notes?: string
}

export interface LinkedInReferenceInput {
  founderName?: string
  linkedinUrl: string
  note?: string
}

export interface SourceItemData {
  url: string
  title: string
  snippet: string
  sourceType: 'rss' | 'api' | 'manual'
  signalsDetected?: string[]
}

export interface DigestOptions {
  month: number
  year: number
  networkSegmentId: string
  includeStages?: string[]
  includeSectors?: string[]
}

export interface DuplicateMatch {
  id: string
  name: string
  website?: string
  similarity: number
  reason: string
}

export interface BudgetStatus {
  dailyUsed: number
  dailyLimit: number
  monthlyUsed: number
  monthlyLimit: number
  isOverBudget: boolean
  percentUsed: number
}

export interface SourcingMetrics {
  date: Date
  discoveries: number
  approvals: number
  duplicatesMerged: number
  avgQualityScore: number
  avgConfidenceScore: number
  spendEstimate: number
  topSources?: string[]
}

export interface APIResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface InvestorData {
  id?: string
  name: string
  geography: InvestorGeography
  type: InvestorType
}

export interface InvestorGeoSummary {
  investors: Array<{
    name: string
    geography: string
    type: string
  }>
  summary: string
}
