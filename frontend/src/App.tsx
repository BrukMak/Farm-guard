import React, { useState } from 'react';
import { PredictionResult } from './types';
import ChatBot from './components/ChatBot';
import SimplifiedSatelliteMonitor from './components/SimplifiedSatelliteMonitor';

type Tab = 'detection' | 'satellite';

// Header Component
const Header: React.FC = () => {
  return (
    <header className="bg-white shadow-lg border-b border-gray-200">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Logo/Icon */}
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center">
              <div className="text-2xl text-white">🛡️</div>
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-teal-800">
                FARM GUARD
              </h1>
              <p className="text-teal-600 text-sm md:text-base font-medium">
                Protecting Your Harvest, One Alert at a Time
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            {/* Team Stock Badge */}
            <div className="hidden md:flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span>Team Stock</span>
            </div>
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span>Ready</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

// API Service
const predictDisease = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('http://localhost:8000/predict', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// Disease Detector Component
interface DiseaseDetectorProps {
  onPredictionComplete?: (result: PredictionResult) => void;
  onOpenChat?: () => void;
}

const DiseaseDetector: React.FC<DiseaseDetectorProps> = ({ onPredictionComplete, onOpenChat }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setResult(null);
    setError(null);
    
    // Create image preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select an image first');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const predictionResult = await predictDisease(selectedFile);
      setResult(predictionResult);
      
      // Notify parent component of prediction completion
      if (onPredictionComplete && predictionResult.success) {
        onPredictionComplete(predictionResult);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze image');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Introduction */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center space-x-3 mb-4">
          <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center">
            <span className="text-3xl text-white">🌾</span>
          </div>
          <div className="text-left">
            <h2 className="text-3xl md:text-4xl font-bold text-teal-800">
              Innovations Transforming Agriculture
            </h2>
            <p className="text-teal-600 font-medium">AI-Powered Crop Protection</p>
          </div>
        </div>
        <p className="text-lg text-gray-700 max-w-2xl mx-auto">
          Upload a clear photo of your crop leaves and get instant AI-powered disease analysis. 
          Our system can identify 20+ common crop diseases with confidence scores.
        </p>
      </div>

      {/* Upload Section */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-teal-800 mb-4">
          Upload Crop Image
        </h3>
        
        <div
          className="border-2 border-dashed border-teal-300 rounded-lg p-8 text-center cursor-pointer hover:border-teal-500 hover:bg-teal-50 transition-all duration-200"
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <div className="space-y-4">
            <div className="text-6xl">📷</div>
            <div>
              <p className="text-xl font-medium text-gray-700 mb-2">
                Upload your crop photo
              </p>
              <p className="text-gray-500">
                Drag and drop an image here, or click to browse
              </p>
            </div>
            <div className="text-sm text-gray-400">
              Supports: JPEG, PNG, WebP • Max size: 10MB
            </div>
          </div>
        </div>

        <input
          id="file-input"
          type="file"
          accept="image/*"
          onChange={handleFileInput}
          className="hidden"
        />

        {imagePreview && (
          <div className="mt-6">
            <h4 className="text-lg font-semibold text-gray-800 mb-4">
              Image Preview
            </h4>
            <div className="relative">
              <img
                src={imagePreview}
                alt="Selected crop"
                className="w-full h-64 object-cover rounded-lg shadow-md"
              />
            </div>
            
            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              <button 
                onClick={handleAnalyze}
                disabled={isLoading}
                className="bg-gradient-to-r from-teal-600 to-green-600 hover:from-teal-700 hover:to-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-all duration-200 flex-1 flex items-center justify-center space-x-2 shadow-lg"
              >
                {isLoading ? (
                  <>
                    <div className="w-5 h-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <span>🔍</span>
                    <span>Analyze Disease</span>
                  </>
                )}
              </button>
              
              <button 
                onClick={() => {
                  setSelectedFile(null);
                  setImagePreview(null);
                  setResult(null);
                  setError(null);
                }}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors duration-200"
              >
                Start Over
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500 bg-red-50">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <h3 className="text-lg font-semibold text-red-800">
                Analysis Failed
              </h3>
              <p className="text-red-600">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Results Display */}
      {result && result.success && (
        <div className="bg-white rounded-xl shadow-lg p-6 space-y-6">
          {/* Main Result */}
          <div className={`border-l-4 p-4 rounded ${
            result.predicted_disease?.toLowerCase().includes('healthy') 
              ? 'bg-green-100 border-green-500' 
              : 'bg-yellow-100 border-yellow-500'
          }`}>
            <div className="flex items-start space-x-4">
              <div className="text-4xl">
                {result.predicted_disease?.toLowerCase().includes('healthy') ? '✅' : '🦠'}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  Most Likely: {result.predicted_disease}
                </h3>
                <div className="text-lg font-semibold text-teal-600">
                  🛡️ Farm Guard Analysis Complete
                </div>
                {result.model_info?.note && (
                  <p className="text-sm text-gray-600 mt-2">
                    {result.model_info.note}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Possible Issues Analysis */}
          {result.top_predictions && result.top_predictions.length > 1 && (() => {
            // Calculate relative probabilities among top 3
            const topThree = result.top_predictions.slice(0, 3);
            const totalConfidence = topThree.reduce((sum: number, pred: any) => sum + pred.confidence, 0);
            const relativeProbabilities = topThree.map((pred: any) => ({
              ...pred,
              relativePercentage: Math.round((pred.confidence / totalConfidence) * 100)
            }));

            return (
              <div>
                <h4 className="text-lg font-semibold text-teal-800 mb-4">
                  🔍 Possible Issues Analysis
                </h4>
                <p className="text-sm text-gray-600 mb-4">
                  Based on image analysis, here are the three most likely scenarios:
                </p>
                <div className="space-y-3">
                  {relativeProbabilities.map((prediction: any, index: number) => (
                    <div
                      key={index}
                      className="relative"
                    >
                      {/* Progress bar background */}
                      <div className="w-full bg-gray-200 rounded-lg h-16 flex items-center p-4">
                        <div 
                          className={`absolute left-0 top-0 h-full rounded-lg transition-all duration-700 ${
                            index === 0 ? 'bg-gradient-to-r from-teal-500 to-green-500' :
                            index === 1 ? 'bg-gradient-to-r from-yellow-400 to-orange-400' :
                            'bg-gradient-to-r from-blue-400 to-purple-400'
                          }`}
                          style={{ width: `${prediction.relativePercentage}%` }}
                        />
                        
                        {/* Content overlay */}
                        <div className="relative z-10 flex items-center justify-between w-full">
                          <div className="flex items-center space-x-3">
                            <span className="text-2xl">
                              {index === 0 ? '🎯' : index === 1 ? '⚠️' : '📊'}
                            </span>
                            <div>
                              <span className="font-semibold text-white text-shadow">
                                {prediction.disease}
                              </span>
                              <div className="text-xs text-white text-shadow opacity-90">
                                {index === 0 ? 'Primary concern' : index === 1 ? 'Alternative possibility' : 'Less likely scenario'}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-white text-lg text-shadow">
                              {prediction.relativePercentage}%
                            </div>
                            <div className="text-xs text-white text-shadow opacity-90">
                              likelihood
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mt-4 p-3 bg-teal-50 rounded-lg border border-teal-200">
                  <p className="text-sm text-teal-700">
                    <strong>Note:</strong> These percentages show relative likelihood among the top possibilities identified by our AI system.
                  </p>
                </div>
              </div>
            );
          })()}

          {/* Recommendations */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
            <h4 className="text-lg font-semibold text-gray-800 mb-3">
              💡 Next Steps
            </h4>
            {result.predicted_disease?.toLowerCase().includes('healthy') ? (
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
          
          {/* Chat with AI Button */}
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={onOpenChat}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
            >
              <span className="text-xl">🤖</span>
              <span>Ask Farm Guard AI about this result</span>
            </button>
            <p className="text-xs text-gray-500 text-center mt-2">
              Get personalized treatment advice and farming tips
            </p>
          </div>
        </div>
      )}

              {/* Tips Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 bg-gradient-to-r from-green-50 to-teal-50 border-l-4 border-teal-500">
          <h3 className="text-lg font-semibold text-teal-800 mb-3">
            🛡️ Farm Guard Protection Tips
          </h3>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start space-x-2">
              <span className="text-teal-600 mt-1">•</span>
              <span>Take photos in good lighting conditions</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-teal-600 mt-1">•</span>
              <span>Focus on affected leaves or plant parts</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-teal-600 mt-1">•</span>
              <span>Ensure the image is clear and not blurry</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-teal-600 mt-1">•</span>
              <span>Include multiple leaves if showing symptoms</span>
            </li>
          </ul>
        </div>
    </div>
  );
};

// Footer Component
const Footer: React.FC = () => {
  return (
    <footer className="bg-gradient-to-r from-teal-800 to-green-800 text-white mt-16">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
              <span className="text-lg">🛡️</span>
            </div>
            <span className="text-xl font-bold">FARM GUARD</span>
          </div>
          <p className="text-teal-100 mb-2">
            Protecting Your Harvest, One Alert at a Time
          </p>
          <p className="text-teal-200 text-sm">
            &copy; 2024 Team Stock - Innovations Transforming Agriculture 🌍
          </p>
        </div>
      </div>
    </footer>
  );
};

// Main App Component
function App() {
  const [activeTab, setActiveTab] = useState<Tab>('detection');
  const [showChat, setShowChat] = useState(false);
  const [lastPrediction, setLastPrediction] = useState<PredictionResult | undefined>(undefined);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-teal-50 to-green-100">
      <Header />
      
      {/* Tab Navigation */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="container mx-auto px-4">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('detection')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                activeTab === 'detection'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <span className="text-lg">🔬</span>
                <span>Disease Detection</span>
              </div>
            </button>
            
            <button
              onClick={() => setActiveTab('satellite')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                activeTab === 'satellite'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <span className="text-lg">🛰️</span>
                <span>Satellite Monitoring</span>
              </div>
            </button>
          </nav>
        </div>
      </div>
      
      <main className="container mx-auto px-4 py-8">
        {activeTab === 'detection' ? (
          <DiseaseDetector 
            onPredictionComplete={setLastPrediction}
            onOpenChat={() => setShowChat(true)}
          />
        ) : (
          <SimplifiedSatelliteMonitor />
        )}
      </main>
      
      <Footer />
      
      {/* Floating Chat Button - Only show on detection tab */}
      {activeTab === 'detection' && (
        <button
          onClick={() => setShowChat(true)}
          className="fixed bottom-6 right-6 bg-gradient-to-r from-teal-600 to-green-600 hover:from-teal-700 hover:to-green-700 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 z-40"
          title="Chat with Farm Guard AI"
        >
          <div className="flex items-center space-x-2">
            <span className="text-2xl">🤖</span>
            <span className="hidden md:inline font-medium">Ask Farm Guard AI</span>
          </div>
        </button>
      )}
      
      {/* Chat Bot */}
      <ChatBot
        predictionResult={lastPrediction}
        isVisible={showChat}
        onClose={() => setShowChat(false)}
      />
    </div>
  );
}

export default App; 