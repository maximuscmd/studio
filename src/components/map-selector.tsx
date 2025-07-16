
'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { GoogleMap, useLoadScript, Marker, Autocomplete } from '@react-google-maps/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const mapContainerStyle = {
  height: '100%',
  width: '100%',
  borderRadius: 'var(--radius)',
};

const center = {
  lat: -6.2088, // Jakarta
  lng: 106.8456,
};

const libraries: ('places')[] = ['places'];

interface MapSelectorProps {
  onSelect: (address: string) => void;
}

export function MapSelector({ onSelect }: MapSelectorProps) {
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    // Client-side check for the environment variable
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (key) {
      setApiKey(key);
    }
  }, []);

  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: apiKey,
    libraries,
    preventGoogleFontsLoading: true,
    // Do not load the script if the key is not available
    id: 'google-map-script',
    skip: !apiKey,
  });

  const [marker, setMarker] = useState(center);
  const [selectedAddress, setSelectedAddress] = useState('');
  
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const onMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      setMarker({ lat, lng });
      
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK' && results && results[0]) {
          setSelectedAddress(results[0].formatted_address);
        } else {
          console.error('Geocoder failed due to: ' + status);
        }
      });
    }
  }, []);
  
  const onLoad = useCallback((autocomplete: google.maps.places.Autocomplete) => {
      autocompleteRef.current = autocomplete;
  }, []);

  const onPlaceChanged = () => {
    if (autocompleteRef.current) {
        const place = autocompleteRef.current.getPlace();
        if (place.geometry?.location) {
            const lat = place.geometry.location.lat();
            const lng = place.geometry.location.lng();
            setMarker({lat, lng});
            setSelectedAddress(place.formatted_address || '');
            // Move map to the selected place
            mapRef.current?.panTo({lat, lng});
            mapRef.current?.setZoom(15);
        }
    }
  };

  const mapRef = useRef<google.maps.Map | null>(null);
  
  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  if (!apiKey) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
          <p className="font-semibold text-destructive">Google Maps API Key is missing.</p>
          <p className="text-sm text-muted-foreground">Please add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your .env file.</p>
      </div>
    );
  }


  if (loadError) {
    return (
        <div className="flex flex-col items-center justify-center h-full text-destructive">
            <p>Error loading maps.</p>
            <p className="text-sm">Please check your API key and network connection.</p>
        </div>
    );
  }

  if (!isLoaded) {
    return <Skeleton className="w-full h-full" />;
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex gap-2">
         <Autocomplete onLoad={onLoad} onPlaceChanged={onPlaceChanged}>
            <Input type="text" placeholder="Search for a location" className="w-96" />
        </Autocomplete>
        <Button onClick={() => onSelect(selectedAddress)} disabled={!selectedAddress}>
          Confirm Address
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">Selected: {selectedAddress || 'None'}</p>
      <div className="flex-grow">
        <GoogleMap
          id="map-selector"
          mapContainerStyle={mapContainerStyle}
          zoom={8}
          center={marker}
          onClick={onMapClick}
          onLoad={onMapLoad}
        >
          <Marker position={marker} />
        </GoogleMap>
      </div>
    </div>
  );
}
