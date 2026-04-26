/**
 * Analysis Report types — mirrors CapstoneProject web types
 */

export interface AnalysisReportSource {
  code: string;
  name: string;
  description?: string;
  website?: string;
  logoUrl?: string;
  status: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AnalysisReportCategory {
  code: string;
  name: string;
  description?: string;
  level: number;
  parentId?: string;
  status: number;
  createdAt: string;
  updatedAt?: string;
  childCategories: AnalysisReportCategory[];
}

export interface AnalysisReport {
  id: string;
  sourceId: string;
  categoryId: string;
  title: string;
  description?: string;
  tickers?: string[];
  sectorId?: string;
  publishDate?: string;
  filePath?: string;
  originalFileName?: string;
  fileExtension?: string;
  mimeType?: string;
  fileSize?: number;
  uploadedBy?: string;
  status: number;
  createdAt: string;
  updatedAt?: string;
}

export interface GetAnalysisReportsParams {
  sourceId?: string;
  categoryId?: string;
  ticker?: string;
  searchTerm?: string;
  status?: number;
  pageIndex?: number;
  pageSize?: number;
}
