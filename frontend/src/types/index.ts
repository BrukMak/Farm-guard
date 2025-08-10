export interface DiseaseClassification {
  disease: string;
  confidence: number;
  percentage: string;
}

export interface PredictionResult {
  success: boolean;
  predicted_disease?: string;
  confidence_percentage?: number;
  top_predictions?: DiseaseClassification[];
  model_info?: {
    name: string;
    note: string;
  };
  error?: string;
}

export interface HealthCheckResponse {
  status: string;
  model_loaded: boolean;
  model_type: string;
  diseases_supported: number;
  note: string;
}

export interface DiseasesResponse {
  diseases: string[];
  count: number;
}

// Chat interfaces
export interface ChatMessage {
  message: string;
  prediction_context?: PredictionResult;
}

export interface ChatResponse {
  response: string;
  success: boolean;
  error?: string;
}

export interface ChatHistoryItem {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  context?: PredictionResult;
} 