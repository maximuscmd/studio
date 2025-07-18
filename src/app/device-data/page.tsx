
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home } from 'lucide-react';
import { DeviceCard } from '@/components/device-card';
import { DeviceActions } from '@/components/device-actions';
import { Skeleton } from '@/components/ui/skeleton';
import { useDevices } from '@/contexts/device-context';

export default function DeviceDataPage() {
  const { devices, loading } = useDevices();
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);

  const handleSelectDevice = (deviceId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedDevices(prev => [...prev, deviceId]);
    } else {
      setSelectedDevices(prev => prev.filter(id => id !== deviceId));
    }
  };
  
  const getSelectedDeviceData = () => {
    return devices.filter(device => selectedDevices.includes(device.id));
  };

  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[...Array(8)].map((_, i) => (
        <Card key={i}>
          <CardHeader className="pt-12">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return (
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Link href="/" passHref>
              <Button variant="outline" size="icon">
                <Home className="h-4 w-4" />
                <span className="sr-only">Home</span>
              </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Device Data</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Device List</CardTitle>
              <CardDescription>Manage your device data here. Select devices to delete.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                {selectedDevices.length > 0 && (
                    <DeviceActions 
                        selectedDevices={getSelectedDeviceData()} 
                        onDevicesDeleted={() => setSelectedDevices([])}
                    />
                )}
                <Button asChild>
                    <Link href="/device-data/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Device
                    </Link>
                </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
             renderLoadingSkeleton()
          ) : devices.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No devices added yet. Click "New Device" to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {devices.map((device) => (
                <DeviceCard 
                  key={device.id} 
                  device={device}
                  isSelected={selectedDevices.includes(device.id)}
                  onSelectChange={handleSelectDevice}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
