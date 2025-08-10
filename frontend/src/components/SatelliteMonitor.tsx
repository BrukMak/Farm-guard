import React, { useState, useRef } from 'react';

interface SatelliteData {
  coordinates: {
    lat: number;
    lng: number;
  };
  zoom: number;
  analysisResults?: {
    diseaseRisk: string;
    pestRisk: string;
    affectedArea: number;
    recommendations: string[];
    confidence: number;
  };
}

const SatelliteMonitor: React.FC = () => {
  const [satelliteData, setSatelliteData] = useState<SatelliteData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [coordinates, setCoordinates] = useState({ lat: '', lng: '' });
  const [zoom, setZoom] = useState(15);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCoordinateAnalysis = async () => {
    if (!coordinates.lat || !coordinates.lng) {
      alert('Please enter valid coordinates');
      return;
    }

    setIsAnalyzing(true);
    
    try {
      const response = await fetch('http://localhost:8000/satellite/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          coordinates: {
            lat: parseFloat(coordinates.lat),
            lng: parseFloat(coordinates.lng)
          },
          zoom: zoom
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setSatelliteData({
          coordinates: result.coordinates,
          zoom,
          analysisResults: result.analysis_results
        });
      } else {
        throw new Error(result.error || 'Analysis failed');
      }
    } catch (error) {
      console.error('Analysis failed:', error);
      alert(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB');
      return;
    }

    setImageFile(file);
    setIsAnalyzing(true);

    try {
      // Convert image to base64
      const base64Image = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.readAsDataURL(file);
      });

      const response = await fetch('http://localhost:8000/satellite/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_data: base64Image,
          zoom: 14
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setSatelliteData({
          coordinates: result.coordinates,
          zoom: 14,
          analysisResults: result.analysis_results
        });
      } else {
        throw new Error(result.error || 'Analysis failed');
      }
    } catch (error) {
      console.error('Analysis failed:', error);
      alert(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'low': return 'text-green-600 bg-green-50';
      case 'moderate': return 'text-yellow-600 bg-yellow-50';
      case 'high': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
          🛰️ Satellite Crop Monitoring
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Monitor large agricultural areas for disease and pest outbreaks using satellite imagery and coordinates
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="space-y-6">
          {/* Coordinate Input */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              📍 Coordinate Analysis
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={coordinates.lat}
                    onChange={(e) => setCoordinates(prev => ({ ...prev, lat: e.target.value }))}
                    placeholder="e.g., 9.0320"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    disabled={isAnalyzing}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={coordinates.lng}
                    onChange={(e) => setCoordinates(prev => ({ ...prev, lng: e.target.value }))}
                    placeholder="e.g., 38.7469"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    disabled={isAnalyzing}
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Zoom Level: {zoom}
                </label>
                <input
                  type="range"
                  min="10"
                  max="18"
                  value={zoom}
                  onChange={(e) => setZoom(parseInt(e.target.value))}
                  className="w-full"
                  disabled={isAnalyzing}
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>Wide Area</span>
                  <span>Detailed View</span>
                </div>
              </div>

              <button
                onClick={handleCoordinateAnalysis}
                disabled={isAnalyzing || !coordinates.lat || !coordinates.lng}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:from-gray-400 disabled:to-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center space-x-2"
              >
                {isAnalyzing ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Analyzing Satellite Data...</span>
                  </>
                ) : (
                  <>
                    <span>🛰️</span>
                    <span>Analyze Area</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Image Upload */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              📸 Satellite Image Upload
            </h3>
            
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-emerald-300 rounded-lg p-8 text-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition-all duration-200"
              >
                <div className="space-y-3">
                  <div className="text-4xl">🛰️</div>
                  <div>
                    <p className="text-lg font-medium text-gray-700">
                      Upload Satellite Image
                    </p>
                    <p className="text-sm text-gray-500">
                      Drag and drop or click to select
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      Supports: JPG, PNG, GeoTIFF (Max 10MB)
                    </p>
                  </div>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.tiff,.tif"
                onChange={handleImageUpload}
                className="hidden"
                disabled={isAnalyzing}
              />

              {imageFile && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  <div className="flex items-center space-x-3">
                    <div className="text-emerald-600">📁</div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-emerald-800">
                        {imageFile.name}
                      </p>
                      <p className="text-xs text-emerald-600">
                        {(imageFile.size / (1024 * 1024)).toFixed(1)} MB
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="space-y-6">
          {satelliteData ? (
            <>
              {/* Map Preview */}
              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  📍 Analysis Location
                </h3>
                
                <div className="bg-gray-100 rounded-lg h-48 flex items-center justify-center">
                  <div className="text-center space-y-2">
                    <div className="text-4xl">🗺️</div>
                    <div className="text-sm text-gray-600">
                      Lat: {satelliteData.coordinates.lat.toFixed(4)}<br/>
                      Lng: {satelliteData.coordinates.lng.toFixed(4)}<br/>
                      Zoom: {satelliteData.zoom}
                    </div>
                    <p className="text-xs text-gray-500">
                      Interactive map integration coming soon
                    </p>
                  </div>
                </div>
              </div>

              {/* Analysis Results */}
              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  📊 Risk Assessment
                </h3>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className={`p-4 rounded-lg ${getRiskColor(satelliteData.analysisResults!.diseaseRisk)}`}>
                      <div className="text-center">
                        <div className="text-2xl mb-2">🦠</div>
                        <div className="font-medium">Disease Risk</div>
                        <div className="text-lg font-bold">
                          {satelliteData.analysisResults!.diseaseRisk}
                        </div>
                      </div>
                    </div>
                    
                    <div className={`p-4 rounded-lg ${getRiskColor(satelliteData.analysisResults!.pestRisk)}`}>
                      <div className="text-center">
                        <div className="text-2xl mb-2">🐛</div>
                        <div className="font-medium">Pest Risk</div>
                        <div className="text-lg font-bold">
                          {satelliteData.analysisResults!.pestRisk}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-blue-800">Affected Area</div>
                        <div className="text-2xl font-bold text-blue-600">
                          {satelliteData.analysisResults!.affectedArea} hectares
                        </div>
                      </div>
                      <div className="text-4xl text-blue-500">📏</div>
                    </div>
                  </div>

                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-700">Confidence Level</div>
                        <div className="text-lg font-bold text-gray-600">
                          {satelliteData.analysisResults!.confidence}%
                        </div>
                      </div>
                      <div className="text-2xl text-gray-500">📈</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recommendations */}
              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  💡 Action Recommendations
                </h3>
                
                <div className="space-y-3">
                  {satelliteData.analysisResults!.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <div className="text-emerald-600 font-bold text-lg">
                        {index + 1}
                      </div>
                      <div className="text-emerald-800 text-sm">
                        {rec}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-xl shadow-lg p-12 border border-gray-200">
              <div className="text-center space-y-4">
                <div className="text-6xl">🛰️</div>
                <h3 className="text-xl font-semibold text-gray-700">
                  Ready for Analysis
                </h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  Enter coordinates or upload a satellite image to begin monitoring your agricultural area for potential disease and pest issues.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Info Section */}
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-emerald-800 mb-3">
          🌾 How Satellite Monitoring Works
        </h3>
        <div className="grid md:grid-cols-3 gap-4 text-sm text-emerald-700">
          <div className="space-y-2">
            <div className="font-medium">📡 Data Collection</div>
            <div>High-resolution satellite imagery captures crop health indicators and stress patterns</div>
          </div>
          <div className="space-y-2">
            <div className="font-medium">🤖 AI Analysis</div>
            <div>Machine learning algorithms detect anomalies, disease signatures, and pest damage</div>
          </div>
          <div className="space-y-2">
            <div className="font-medium">📊 Risk Assessment</div>
            <div>Comprehensive reports with actionable recommendations for targeted interventions</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SatelliteMonitor; 