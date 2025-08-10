import React, { useState, useEffect, useRef } from 'react';

interface MonitoringZone {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  radius: number; // in meters
  active: boolean;
  lastAnalysis?: Date;
  riskLevel?: 'Low' | 'Moderate' | 'High';
  alerts: Alert[];
}

interface Alert {
  id: string;
  type: 'disease' | 'pest' | 'weather';
  severity: 'Low' | 'Moderate' | 'High';
  message: string;
  timestamp: Date;
  coordinates: { lat: number; lng: number };
}

interface SatelliteAnalysis {
  success: boolean;
  coordinates: { lat: number; lng: number };
  analysis_results?: {
    diseaseRisk: string;
    pestRisk: string;
    affectedArea: number;
    recommendations: string[];
    confidence: number;
    ndviValue?: number;
    changeDetection?: {
      change: number;
      timeframe: string;
    };
    vegetationHealth?: string;
    cropType?: string;
    weatherRisk?: string;
  };
  error?: string;
}

const SimplifiedSatelliteMonitor: React.FC = () => {
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [coordinates, setCoordinates] = useState({ lat: '', lng: '' });
  const [monitoringZones, setMonitoringZones] = useState<MonitoringZone[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoMonitoring, setAutoMonitoring] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<SatelliteAnalysis | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Get current location on component mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setCurrentLocation(coords);
          setCoordinates({
            lat: coords.lat.toString(),
            lng: coords.lng.toString()
          });
        },
        (error) => {
          console.warn('Geolocation error:', error);
          // Set default Ethiopia coordinates
          setCoordinates({ lat: '9.0320', lng: '38.7469' });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    } else {
      // Set default Ethiopia coordinates
      setCoordinates({ lat: '9.0320', lng: '38.7469' });
    }
  }, []);

  // Auto-monitoring effect
  useEffect(() => {
    if (autoMonitoring && monitoringZones.length > 0) {
      intervalRef.current = setInterval(() => {
        checkAllZones();
      }, 30000); // Check every 30 seconds for demo
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [autoMonitoring, monitoringZones]);

  const analyzeLocation = async (coordinates: { lat: number; lng: number }) => {
    setIsAnalyzing(true);
    
    try {
      const response = await fetch('http://localhost:8000/satellite/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          coordinates,
          zoom: 15,
          analysis_type: 'realtime'
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      setAnalysisResults(result);

      // Check if we need to create an alert
      if (result.success && result.analysis_results) {
        const { diseaseRisk, pestRisk } = result.analysis_results;
        if (diseaseRisk === 'High' || pestRisk === 'High') {
          createAlert(coordinates, diseaseRisk, pestRisk);
        }
      }

      return result;
    } catch (error) {
      console.error('Analysis failed:', error);
      throw error;
    } finally {
      setIsAnalyzing(false);
    }
  };

  const createAlert = (coordinates: { lat: number; lng: number }, diseaseRisk: string, pestRisk: string) => {
    const alertType = diseaseRisk === 'High' ? 'disease' : 'pest';
    const severity = diseaseRisk === 'High' || pestRisk === 'High' ? 'High' : 'Moderate';
    
    const newAlert: Alert = {
      id: Date.now().toString(),
      type: alertType,
      severity: severity as 'Low' | 'Moderate' | 'High',
      message: `${severity} ${alertType} risk detected at coordinates ${coordinates.lat.toFixed(4)}, ${coordinates.lng.toFixed(4)}`,
      timestamp: new Date(),
      coordinates
    };

    setAlerts(prev => [newAlert, ...prev.slice(0, 9)]); // Keep last 10 alerts

    // Request notification permission and show notification
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('🚨 Farm Guard Alert', {
          body: newAlert.message,
          icon: '/favicon.ico'
        });
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            new Notification('🚨 Farm Guard Alert', {
              body: newAlert.message,
              icon: '/favicon.ico'
            });
          }
        });
      }
    }
  };

  const handleCoordinateAnalysis = async () => {
    if (!coordinates.lat || !coordinates.lng) {
      alert('Please enter valid coordinates');
      return;
    }

    const coords = {
      lat: parseFloat(coordinates.lat),
      lng: parseFloat(coordinates.lng)
    };

    try {
      await analyzeLocation(coords);
    } catch (error) {
      alert(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
          zoom: 14,
          analysis_type: 'image_analysis'
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setAnalysisResults(result);
        
        // Check for alerts
        if (result.analysis_results) {
          const { diseaseRisk, pestRisk } = result.analysis_results;
          if (diseaseRisk === 'High' || pestRisk === 'High') {
            createAlert(result.coordinates, diseaseRisk, pestRisk);
          }
        }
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

  const addMonitoringZone = () => {
    if (!coordinates.lat || !coordinates.lng) {
      alert('Please enter valid coordinates first');
      return;
    }

    const zoneName = prompt('Enter a name for this monitoring zone:');
    if (!zoneName) return;

    const newZone: MonitoringZone = {
      id: Date.now().toString(),
      name: zoneName,
      coordinates: {
        lat: parseFloat(coordinates.lat),
        lng: parseFloat(coordinates.lng)
      },
      radius: 1000, // 1km radius
      active: true,
      alerts: []
    };

    setMonitoringZones(prev => [...prev, newZone]);
  };

  const checkAllZones = async () => {
    if (isAnalyzing) return;

    for (const zone of monitoringZones.filter(z => z.active)) {
      try {
        const result = await analyzeLocation(zone.coordinates);
        
        // Update zone with latest analysis
        setMonitoringZones(prev => prev.map(z => 
          z.id === zone.id 
            ? { 
                ...z, 
                lastAnalysis: new Date(),
                riskLevel: result.analysis_results?.diseaseRisk === 'High' || result.analysis_results?.pestRisk === 'High' 
                  ? 'High' 
                  : result.analysis_results?.diseaseRisk === 'Moderate' || result.analysis_results?.pestRisk === 'Moderate'
                  ? 'Moderate'
                  : 'Low'
              }
            : z
        ));
      } catch (error) {
        console.error(`Failed to analyze zone ${zone.name}:`, error);
      }
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setCurrentLocation(coords);
          setCoordinates({
            lat: coords.lat.toString(),
            lng: coords.lng.toString()
          });
        },
        (error) => {
          console.error('Geolocation error:', error);
          alert('Unable to get current location. Please enter coordinates manually.');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  const getRiskColor = (risk?: string) => {
    switch (risk) {
      case 'High': return 'text-red-600 bg-red-100 border-red-300';
      case 'Moderate': return 'text-yellow-600 bg-yellow-100 border-yellow-300';
      case 'Low': return 'text-green-600 bg-green-100 border-green-300';
      default: return 'text-gray-600 bg-gray-100 border-gray-300';
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'disease': return '🦠';
      case 'pest': return '🐛';
      case 'weather': return '🌧️';
      default: return '⚠️';
    }
  };

  const removeZone = (zoneId: string) => {
    setMonitoringZones(prev => prev.filter(z => z.id !== zoneId));
  };

  const toggleZoneActive = (zoneId: string) => {
    setMonitoringZones(prev => prev.map(z => 
      z.id === zoneId ? { ...z, active: !z.active } : z
    ));
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
          🛰️ Satellite Crop Monitoring
        </h1>
        <p className="text-gray-600 max-w-3xl mx-auto">
          Advanced satellite monitoring with automatic alerts for disease and pest detection across agricultural areas
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={getCurrentLocation}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
            >
              <span>📍</span>
              <span>Use Current Location</span>
            </button>

            <button
              onClick={addMonitoringZone}
              disabled={!coordinates.lat || !coordinates.lng}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
            >
              <span>➕</span>
              <span>Add Monitoring Zone</span>
            </button>

            <button
              onClick={handleCoordinateAnalysis}
              disabled={!coordinates.lat || !coordinates.lng || isAnalyzing}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
            >
              {isAnalyzing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <span>🔍</span>
                  <span>Analyze Location</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={autoMonitoring}
                onChange={(e) => setAutoMonitoring(e.target.checked)}
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm font-medium text-gray-700">Auto Monitoring</span>
            </label>

            <div className={`px-3 py-1 rounded-full text-sm font-medium ${
              autoMonitoring ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
            }`}>
              {autoMonitoring ? '🟢 Active' : '⚪ Inactive'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Input Section */}
        <div className="lg:col-span-2 space-y-6">
          {/* Coordinate Input */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              📍 Location Coordinates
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

              {currentLocation && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="text-sm text-blue-700">
                    📱 <strong>Current Location:</strong> {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                  </div>
                </div>
              )}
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

          {/* Analysis Results */}
          {analysisResults && analysisResults.success && (
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">📊 Analysis Results</h3>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className={`p-4 rounded-lg border ${getRiskColor(analysisResults.analysis_results?.diseaseRisk)}`}>
                  <div className="text-center">
                    <div className="text-2xl mb-2">🦠</div>
                    <div className="font-medium">Disease Risk</div>
                    <div className="text-lg font-bold">{analysisResults.analysis_results?.diseaseRisk}</div>
                  </div>
                </div>
                
                <div className={`p-4 rounded-lg border ${getRiskColor(analysisResults.analysis_results?.pestRisk)}`}>
                  <div className="text-center">
                    <div className="text-2xl mb-2">🐛</div>
                    <div className="font-medium">Pest Risk</div>
                    <div className="text-lg font-bold">{analysisResults.analysis_results?.pestRisk}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="font-medium text-blue-800">Affected Area</div>
                      <div className="text-blue-600">{analysisResults.analysis_results?.affectedArea} hectares</div>
                    </div>
                    <div>
                      <div className="font-medium text-blue-800">Confidence</div>
                      <div className="text-blue-600">{analysisResults.analysis_results?.confidence}%</div>
                    </div>
                  </div>
                </div>

                {analysisResults.analysis_results?.ndviValue && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="font-medium text-green-800">NDVI Value</div>
                        <div className="text-green-600">{analysisResults.analysis_results.ndviValue}</div>
                      </div>
                      <div>
                        <div className="font-medium text-green-800">Vegetation Health</div>
                        <div className="text-green-600">{analysisResults.analysis_results.vegetationHealth}</div>
                      </div>
                    </div>
                  </div>
                )}

                {analysisResults.analysis_results?.recommendations && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <div className="font-medium text-gray-800 mb-2">📋 Recommendations</div>
                    <div className="space-y-1">
                      {analysisResults.analysis_results.recommendations.slice(0, 4).map((rec, index) => (
                        <div key={index} className="text-sm text-gray-700 flex items-start space-x-2">
                          <span className="text-emerald-600 font-bold">{index + 1}.</span>
                          <span>{rec}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Monitoring Zones */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">🎯 Monitoring Zones</h3>
            
            {monitoringZones.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">🗺️</div>
                <p>No monitoring zones yet</p>
                <p className="text-sm">Add coordinates to create zones</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {monitoringZones.map(zone => (
                  <div key={zone.id} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-medium text-gray-800">{zone.name}</div>
                      <div className="flex items-center space-x-2">
                        <div className={`px-2 py-1 rounded text-xs font-medium ${getRiskColor(zone.riskLevel)}`}>
                          {zone.riskLevel || 'Pending'}
                        </div>
                        <button
                          onClick={() => toggleZoneActive(zone.id)}
                          className={`text-xs px-2 py-1 rounded ${
                            zone.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {zone.active ? 'Active' : 'Inactive'}
                        </button>
                        <button
                          onClick={() => removeZone(zone.id)}
                          className="text-red-600 hover:text-red-800 text-xs"
                          title="Remove zone"
                        >
                          ❌
                        </button>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600">
                      📍 {zone.coordinates.lat.toFixed(4)}, {zone.coordinates.lng.toFixed(4)}
                    </div>
                    {zone.lastAnalysis && (
                      <div className="text-xs text-gray-500 mt-1">
                        Last checked: {zone.lastAnalysis.toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real-time Alerts */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">🚨 Real-time Alerts</h3>
            
            {alerts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">✅</div>
                <p>No alerts</p>
                <p className="text-sm">All monitored areas are healthy</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {alerts.map(alert => (
                  <div key={alert.id} className={`border rounded-lg p-3 ${getRiskColor(alert.severity)}`}>
                    <div className="flex items-start space-x-2">
                      <div className="text-lg">{getAlertIcon(alert.type)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium">{alert.message}</div>
                        <div className="text-xs opacity-75 mt-1">
                          {alert.timestamp.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-emerald-800 mb-3">🛰️ Satellite Data Sources</h3>
        <div className="grid md:grid-cols-2 gap-4 text-sm text-emerald-700">
          <div className="space-y-2">
            <div>🌍 <strong>Sentinel-2 (ESA)</strong> - 10m resolution optical imagery</div>
            <div>🛰️ <strong>Landsat 8/9 (NASA)</strong> - 30m multispectral analysis</div>
          </div>
          <div className="space-y-2">
            <div>📡 <strong>MODIS (NASA)</strong> - Daily vegetation monitoring</div>
            <div>🗺️ <strong>Copernicus Programme</strong> - Free satellite data access</div>
          </div>
        </div>
        <div className="mt-3 text-xs text-emerald-600">
          All satellite data sources are free and updated regularly for agricultural monitoring
        </div>
      </div>
    </div>
  );
};

export default SimplifiedSatelliteMonitor; 