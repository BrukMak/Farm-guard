import React from 'react';
import { PredictionResult } from '../types';

interface ResultsDisplayProps {
  result: PredictionResult;
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ result }) => {
  if (!result.success) {
    return (
      <div className="card border-l-4 border-red-500 bg-red-50">
        <div className="flex items-center space-x-3">
          <span className="text-2xl">❌</span>
          <div>
            <h3 className="text-lg font-semibold text-red-800">
              Analysis Failed
            </h3>
            <p className="text-red-600">{result.error}</p>
          </div>
        </div>
      </div>
    );
  }

  const isHealthy = result.predicted_disease?.toLowerCase().includes('healthy');
  const confidenceLevel = result.confidence_percentage || 0;
  
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 70) return 'text-green-600';
    if (confidence >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceBg = (confidence: number) => {
    if (confidence >= 70) return 'bg-green-100 border-green-500';
    if (confidence >= 40) return 'bg-yellow-100 border-yellow-500';
    return 'bg-red-100 border-red-500';
  };

  return (
    <div className="space-y-6">
      {/* Main Result */}
      <div className={`card border-l-4 ${getConfidenceBg(confidenceLevel)}`}>
        <div className="flex items-start space-x-4">
          <div className="text-4xl">
            {isHealthy ? '✅' : '🦠'}
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              {result.predicted_disease}
            </h3>
            <div className={`text-lg font-semibold ${getConfidenceColor(confidenceLevel)}`}>
              Confidence: {confidenceLevel}%
            </div>
            {result.model_info?.note && (
              <p className="text-sm text-gray-600 mt-2">
                {result.model_info.note}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Confidence Visualization */}
      <div className="card">
        <h4 className="text-lg font-semibold text-gray-800 mb-3">
          Confidence Level
        </h4>
        <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
          <div
            className={`h-3 rounded-full transition-all duration-500 ${
              confidenceLevel >= 70 
                ? 'bg-green-500' 
                : confidenceLevel >= 40 
                  ? 'bg-yellow-500' 
                  : 'bg-red-500'
            }`}
            style={{ width: `${Math.min(confidenceLevel, 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-sm text-gray-600">
          <span>Low (0%)</span>
          <span>Medium (50%)</span>
          <span>High (100%)</span>
        </div>
      </div>

      {/* Top Predictions */}
      {result.top_predictions && result.top_predictions.length > 1 && (
        <div className="card">
          <h4 className="text-lg font-semibold text-gray-800 mb-4">
            Top Predictions
          </h4>
          <div className="space-y-3">
            {result.top_predictions.map((prediction, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                  </span>
                  <span className="font-medium text-gray-800">
                    {prediction.disease}
                  </span>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-gray-800">
                    {prediction.percentage}%
                  </div>
                  <div className="text-sm text-gray-600">
                    confidence
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      <div className="card bg-blue-50 border-l-4 border-blue-500">
        <h4 className="text-lg font-semibold text-gray-800 mb-3">
          💡 Next Steps
        </h4>
        {isHealthy ? (
          <div className="space-y-2 text-gray-700">
            <p>✅ Your crop appears healthy!</p>
            <p>• Continue regular monitoring</p>
            <p>• Maintain good agricultural practices</p>
            <p>• Check again if symptoms appear</p>
          </div>
        ) : (
          <div className="space-y-2 text-gray-700">
            <p>⚠️ Potential disease detected</p>
            <p>• Consult with agricultural extension officer</p>
            <p>• Take additional photos from different angles</p>
            <p>• Consider professional diagnosis</p>
            <p>• Implement appropriate treatment if confirmed</p>
          </div>
        )}
      </div>

      {/* Model Info */}
      {result.model_info && (
        <div className="card bg-gray-50">
          <h4 className="text-sm font-medium text-gray-600 mb-2">
            Model Information
          </h4>
          <p className="text-sm text-gray-700">
            Type: {result.model_info.name}
          </p>
          {confidenceLevel < 50 && (
            <p className="text-sm text-amber-600 mt-2">
              ⚠️ Low confidence score. Consider taking a clearer photo or consulting an expert.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default ResultsDisplay; 