import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Circle } from 'react-leaflet';
import { LatLng, Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in React Leaflet
delete (Icon.Default.prototype as any)._getIconUrl;
Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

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
  };
  error?: string;
}

// Location Marker Component
const LocationMarker: React.FC<{ onLocationSelect: (lat: number, lng: number) => void }> = ({ onLocationSelect }) => {
  const [position, setPosition] = useState<LatLng | null>(null);
  
  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng);
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
    locationfound(e) {
      setPosition(e.latlng);
      map.flyTo(e.latlng, map.getZoom());
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  return position === null ? null : (
    <Marker position={position}>
      <Popup>📍 Selected monitoring location</Popup>
    </Marker>
  );
};

const EnhancedSatelliteMonitor: React.FC = () => {
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [monitoringZones, setMonitoringZones] = useState<MonitoringZone[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoMonitoring, setAutoMonitoring] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<SatelliteAnalysis | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([9.0320, 38.7469]); // Default to Ethiopia
  const [mapZoom, setMapZoom] = useState(8);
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
          setSelectedLocation(coords);
          setMapCenter([coords.lat, coords.lng]);
          setMapZoom(12);
        },
        (error) => {
          console.warn('Geolocation error:', error);
          // Keep default Ethiopia coordinates
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    }
  }, []);

  // Auto-monitoring effect
  useEffect(() => {
    if (autoMonitoring && monitoringZones.length > 0) {
      intervalRef.current = setInterval(() => {
        checkAllZones();
      }, 30000); // Check every 30 seconds for demo (in production: every few hours)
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

  const handleLocationSelect = (lat: number, lng: number) => {
    setSelectedLocation({ lat, lng });
  };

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

    // In a real app, this would trigger notifications/SMS/email
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('🚨 Farm Guard Alert', {
        body: newAlert.message,
        icon: '/favicon.ico'
      });
    }
  };

  const addMonitoringZone = () => {
    if (!selectedLocation) {
      alert('Please select a location on the map first');
      return;
    }

    const zoneName = prompt('Enter a name for this monitoring zone:');
    if (!zoneName) return;

    const newZone: MonitoringZone = {
      id: Date.now().toString(),
      name: zoneName,
      coordinates: selectedLocation,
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

  const requestNotificationPermission = () => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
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

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
          🛰️ Enhanced Satellite Monitoring
        </h1>
        <p className="text-gray-600 max-w-3xl mx-auto">
          Real-time satellite monitoring with automatic alerts for disease and pest detection across agricultural areas
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                if (navigator.geolocation) {
                  navigator.geolocation.getCurrentPosition(
                    (position) => {
                      const coords = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                      };
                      setCurrentLocation(coords);
                      setSelectedLocation(coords);
                      setMapCenter([coords.lat, coords.lng]);
                      setMapZoom(12);
                    }
                  );
                }
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
            >
              <span>📍</span>
              <span>Use Current Location</span>
            </button>

            <button
              onClick={addMonitoringZone}
              disabled={!selectedLocation}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
            >
              <span>➕</span>
              <span>Add Monitoring Zone</span>
            </button>

            <button
              onClick={() => selectedLocation && analyzeLocation(selectedLocation)}
              disabled={!selectedLocation || isAnalyzing}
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
                  <span>Analyze Selected</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={autoMonitoring}
                onChange={(e) => {
                  setAutoMonitoring(e.target.checked);
                  if (e.target.checked) {
                    requestNotificationPermission();
                  }
                }}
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
        {/* Map Section */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              🗺️ Interactive Satellite Map
            </h3>
            
            <div className="h-96 rounded-lg overflow-hidden border border-gray-300">
              <MapContainer
                center={mapCenter}
                zoom={mapZoom}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                
                {/* Satellite Layer Toggle - In production, use Mapbox or similar */}
                <TileLayer
                  attribution='Satellite imagery'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                  opacity={0.6}
                />

                <LocationMarker onLocationSelect={handleLocationSelect} />

                {/* Current Location */}
                {currentLocation && (
                  <Marker position={[currentLocation.lat, currentLocation.lng]}>
                    <Popup>📱 Your current location</Popup>
                  </Marker>
                )}

                {/* Monitoring Zones */}
                {monitoringZones.map(zone => (
                  <React.Fragment key={zone.id}>
                    <Marker position={[zone.coordinates.lat, zone.coordinates.lng]}>
                      <Popup>
                        <div className="text-center">
                          <strong>{zone.name}</strong><br/>
                          Status: {zone.active ? '🟢 Active' : '🔴 Inactive'}<br/>
                          Risk: <span className={getRiskColor(zone.riskLevel)}>{zone.riskLevel || 'Unknown'}</span>
                        </div>
                      </Popup>
                    </Marker>
                    <Circle
                      center={[zone.coordinates.lat, zone.coordinates.lng]}
                      radius={zone.radius}
                      pathOptions={{
                        color: zone.riskLevel === 'High' ? '#ef4444' : zone.riskLevel === 'Moderate' ? '#f59e0b' : '#10b981',
                        fillOpacity: 0.2
                      }}
                    />
                  </React.Fragment>
                ))}
              </MapContainer>
            </div>

            <div className="mt-4 text-sm text-gray-600">
              💡 <strong>Instructions:</strong> Click on the map to select a location for analysis, or use "Current Location" to monitor your farm automatically.
            </div>
          </div>

          {/* Analysis Results */}
          {analysisResults && analysisResults.success && (
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">📊 Latest Analysis Results</h3>
              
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
                  <div className="text-sm font-medium text-blue-800">
                    Affected Area: {analysisResults.analysis_results?.affectedArea} hectares
                  </div>
                  <div className="text-sm text-blue-600">
                    Confidence: {analysisResults.analysis_results?.confidence}%
                  </div>
                </div>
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
                <p className="text-sm">Click on the map to add zones</p>
              </div>
            ) : (
              <div className="space-y-3">
                {monitoringZones.map(zone => (
                  <div key={zone.id} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-medium text-gray-800">{zone.name}</div>
                      <div className={`px-2 py-1 rounded text-xs font-medium ${getRiskColor(zone.riskLevel)}`}>
                        {zone.riskLevel || 'Pending'}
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

          {/* Data Sources */}
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-emerald-800 mb-3">🛰️ Data Sources</h3>
            <div className="space-y-2 text-sm text-emerald-700">
              <div>🌍 <strong>Sentinel-2</strong> - 10m resolution optical imagery</div>
              <div>🛰️ <strong>Landsat 8/9</strong> - Multispectral analysis</div>
              <div>📡 <strong>MODIS</strong> - Daily vegetation monitoring</div>
              <div>🗺️ <strong>OpenStreetMap</strong> - High-resolution mapping</div>
            </div>
            <div className="mt-3 text-xs text-emerald-600">
              All satellite data sources are free and updated regularly
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedSatelliteMonitor; 