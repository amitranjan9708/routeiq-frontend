import React, { useState } from 'react';
import { SearchForm } from './components/SearchForm';
import { RouteCard } from './components/RouteCard';
import { RouteDetail } from './components/RouteDetail';
import { searchRoutes } from './api/client';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

function App() {
  const [routes, setRoutes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [mode, setMode] = useState('cheapest');
  const [lastSearch, setLastSearch] = useState(null);
  const [selectedHubs, setSelectedHubs] = useState([]);
  const [flightProviders, setFlightProviders] = useState(null);

  // Get unique hubs with coordinates
  const availableHubs = React.useMemo(() => {
    const hubMap = new Map();
    routes.forEach(r => {
      if (r.hubName && !hubMap.has(r.hubName)) {
        hubMap.set(r.hubName, {
          name: r.hubName,
          lat: r.hubLat,
          lng: r.hubLng
        });
      }
    });
    return Array.from(hubMap.values());
  }, [routes]);

  // Extract Origin
  const mapOrigin = React.useMemo(() => {
    const r = routes.find(r => r.originName && r.originLat && r.originLng);
    return r ? { name: r.originName, lat: r.originLat, lng: r.originLng } : null;
  }, [routes]);

  // Sync selected hubs when routes change
  React.useEffect(() => {
    setSelectedHubs(availableHubs.map(h => h.name));
  }, [availableHubs]);

  const filteredRoutes = React.useMemo(() => {
    if (selectedHubs.length === 0) return routes;
    return routes.filter(r => r.hubName && selectedHubs.includes(r.hubName));
  }, [routes, selectedHubs]);

  const handleHubToggle = (hub) => {
    setSelectedHubs(prev => 
      prev.includes(hub) ? prev.filter(h => h !== hub) : [...prev, hub]
    );
  };

  const handleSearch = async (data) => {
    setIsLoading(true);
    setHasSearched(true);
    setLastSearch(data);
    setSelectedRoute(null);
    try {
      const response = await searchRoutes({ ...data, mode });
      setRoutes(response.routes);
      setFlightProviders(response.flightProviders ?? null);
    } catch (err) {
      console.error(err);
      alert('Failed to search routes. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  const handleModeChange = async (newMode) => {
    setMode(newMode);
    if (lastSearch) {
      setIsLoading(true);
      try {
        const response = await searchRoutes({ ...lastSearch, mode: newMode });
        setRoutes(response.routes);
        setFlightProviders(response.flightProviders ?? null);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <>
      {/* Header */}
      <header className="site-header">
        <div className="header-inner">
          <a className="logo" href="#">
            <div className="logo-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-3.5 3.5L3 15l-1.5 1.5c-.3.3-.3.8 0 1.1l3.4 3.4c.3.3.8.3 1.1 0L7.5 19.5 7 17l3.5-3.5 4 6c.4.6 1 .5 1.6 0l1.2-1.2c.5-.4.5-.9 0-1.2Z"/></svg>
            </div>
            <span className="logo-text">Route<span>IQ</span></span>
          </a>
          <nav className="header-nav">
            <button className="nav-link active">Flights</button>
            <button className="nav-link">Trains</button>
            <button className="nav-link">Buses</button>
            <button className="nav-link">Hotels</button>
          </nav>
          <div className="header-right">
            <button className="nav-link">My Trips</button>
          </div>
        </div>
      </header>

      {/* Hero + Search */}
      <div className="hero-band">
        <div className="hero-band-inner">
          <h1 className="hero-title">India's Smartest Multi-Modal Travel Planner</h1>
          <p className="hero-sub">Google Flights, Kiwi & Skyscanner • Trains • Cabs • Door-to-door pricing</p>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 16px' }}>
        <div className="search-box">
          <SearchForm onSearch={handleSearch} isLoading={isLoading} />
        </div>
      </div>

      {/* Results area */}
      {hasSearched && (
        <div className={`main-layout ${selectedRoute || isLoading || routes.length === 0 ? 'no-sidebar' : ''}`}>
          {/* Sidebar filters */}
          {!selectedRoute && !isLoading && routes.length > 0 && mapOrigin && (
            <aside className="sidebar-panel map-panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="sidebar-title" style={{ padding: '16px 16px 10px', marginBottom: 0, borderBottom: 'none', position: 'absolute', zIndex: 1000, background: 'rgba(255,255,255,0.9)', right: 0, borderBottomLeftRadius: 8 }}>
                📍 Filter via Hubs
              </div>
              <MapContainer 
                center={[mapOrigin.lat, mapOrigin.lng]} 
                zoom={5} 
                style={{ height: '100%', minHeight: 400, width: '100%', background: '#f8f9fa' }}
                zoomControl={false}
              >
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
                  attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
                />
                
                {/* Origin Marker */}
                <CircleMarker center={[mapOrigin.lat, mapOrigin.lng]} radius={7} pathOptions={{ color: '#000', fillColor: '#000', fillOpacity: 1, weight: 2 }}>
                  <Tooltip permanent direction="bottom" offset={[0, 10]} className="map-tooltip-origin">
                    {mapOrigin.name} (Origin)
                  </Tooltip>
                </CircleMarker>

                {/* Hub Markers */}
                {availableHubs.map(hub => {
                  if (!hub.lat || !hub.lng) return null;
                  const isSelected = selectedHubs.includes(hub.name);
                  return (
                    <CircleMarker 
                      key={hub.name}
                      center={[hub.lat, hub.lng]} 
                      radius={6}
                      pathOptions={{ 
                        color: isSelected ? '#1a56db' : '#9ca3af', 
                        fillColor: isSelected ? '#1a56db' : '#fff', 
                        fillOpacity: 1, 
                        weight: 2 
                      }}
                      eventHandlers={{
                        click: () => handleHubToggle(hub.name),
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -10]} className="map-tooltip-hub">
                        {hub.name}
                      </Tooltip>
                    </CircleMarker>
                  );
                })}
              </MapContainer>
            </aside>
          )}

          <main>
            {!selectedRoute ? (
              <>
                {/* Sort bar */}
                {flightProviders?.skyscanner?.configured &&
                  !flightProviders.skyscanner.resultsInSearch &&
                  !flightProviders.skyscanner.available && (
                    <div className="provider-warn" role="status">
                      Skyscanner fares are unavailable right now (
                      {flightProviders.skyscanner.lastError || 'blocked'}). Showing Google
                      Flights and Kiwi results only.
                    </div>
                  )}

                {!isLoading && routes.length > 0 && (
                  <div className="results-topbar">
                    <div className="results-info">
                      <div className="results-route">
                        {lastSearch?.origin} → {lastSearch?.destination}
                      </div>
                      <div className="results-count">{filteredRoutes.length} route options found</div>
                    </div>
                    <div className="sort-pills">
                      {[
                        { key: 'cheapest', label: 'Cheapest', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> },
                        { key: 'balanced', label: 'Best Value', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg> },
                        { key: 'fastest', label: 'Fastest', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg> },
                      ].map(m => (
                        <button
                          key={m.key}
                          className={`sort-pill ${mode === m.key ? 'active' : ''}`}
                          onClick={() => handleModeChange(m.key)}
                        >
                          {m.icon} {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isLoading ? (
                  <div className="loading-wrap">
                    <div className="loading-spinner" />
                    <div className="loading-text">Searching best routes...</div>
                    <div className="loading-sub">Fetching Google, Kiwi & Skyscanner fares • Comparing options</div>
                  </div>
                ) : filteredRoutes.length > 0 ? (
                  filteredRoutes.map((route, idx) => (
                    <RouteCard
                      key={route.id}
                      route={route}
                      rank={idx}
                      onClick={() => setSelectedRoute(route)}
                    />
                  ))
                ) : (
                  <div className="empty-wrap">
                    <div className="empty-icon">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-3.5 3.5L3 15l-1.5 1.5c-.3.3-.3.8 0 1.1l3.4 3.4c.3.3.8.3 1.1 0L7.5 19.5 7 17l3.5-3.5 4 6c.4.6 1 .5 1.6 0l1.2-1.2c.5-.4.5-.9 0-1.2Z"/></svg>
                    </div>
                    <div className="empty-title">No routes found</div>
                    <div className="empty-sub">Try a different city pair or check the backend is running</div>
                  </div>
                )}
              </>
            ) : (
              <RouteDetail
                route={selectedRoute}
                origin={lastSearch?.origin}
                destination={lastSearch?.destination}
                travelDate={lastSearch?.date}
                onBack={() => setSelectedRoute(null)}
              />
            )}
          </main>
        </div>
      )}

      {!hasSearched && (
        <div className="empty-wrap" style={{ paddingTop: 64 }}>
          <div className="empty-icon" style={{ color: 'var(--blue-primary)' }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-3.5 3.5L3 15l-1.5 1.5c-.3.3-.3.8 0 1.1l3.4 3.4c.3.3.8.3 1.1 0L7.5 19.5 7 17l3.5-3.5 4 6c.4.6 1 .5 1.6 0l1.2-1.2c.5-.4.5-.9 0-1.2Z"/></svg>
          </div>
          <div className="empty-title">Search for flights, trains & more</div>
          <div className="empty-sub">RouteIQ finds the smartest way to travel between any two Indian cities</div>
        </div>
      )}
    </>
  );
}

export default App;
