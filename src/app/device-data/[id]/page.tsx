
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { type Device } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Pencil, HardDrive, Building, MapPin, Hash, Info, Type, BadgeCheck } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function DevicePreviewPage() {
  const params = useParams();
  const [device, setDevice] = useState<Device | null>(null);
  const [loading, setLoading] = useState(true);

  const deviceId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    if (!deviceId) {
        setLoading(false);
        return;
    }
    const fetchDevice = async () => {
        try {
            const deviceDocRef = doc(db, 'devices', deviceId);
            const deviceDoc = await getDoc(deviceDocRef);
            if (deviceDoc.exists()) {
              setDevice({ id: deviceDoc.id, ...deviceDoc.data() } as Device);
            } else {
              setDevice(null);
            }
        } catch (error) {
            console.error("Error fetching device:", error);
            setDevice(null);
        } finally {
            setLoading(false);
        }
    }
    fetchDevice();
  }, [deviceId]);

  const handlePrint = () => {
    window.print();
  };
  
  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
           <Skeleton className="h-10 w-10 rounded-md" />
           <Skeleton className="h-8 w-48" />
        </div>
        <Card className="print:shadow-none print:border-none">
            <CardHeader>
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-40 w-full" />
            </CardContent>
        </Card>
      </main>
    );
  }

  if (!device) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <HardDrive className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Device Not Found</h1>
        <p className="text-muted-foreground mb-4">The device you are looking for does not exist or has been deleted.</p>
        <Button asChild>
          <Link href="/device-data">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Device List
          </Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/device-data">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to device list</span>
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Device Preview</h1>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button asChild>
            <Link href={`/device-data/${device.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>

      <Card id="print-area" className="print:shadow-none print:border-none">
        <CardHeader className="flex-row items-start gap-4">
            <div className="bg-primary/10 p-3 rounded-md print:hidden">
                <HardDrive className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
                <CardTitle className="text-2xl">{device.name}</CardTitle>
                <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                  {device.clientName && <span className="flex items-center gap-1"><Building className="h-4 w-4" /> {device.clientName}</span>}
                  {device.location && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {device.location}</span>}
                </CardDescription>
            </div>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
              <div className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Serial Number:</span>
                <span className="text-muted-foreground">{device.serialNumber || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Brand:</span>
                <span className="text-muted-foreground">{device.brand || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Type className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Type:</span>
                <span className="text-muted-foreground">{device.type || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Model:</span>
                <span className="text-muted-foreground">{device.model || 'N/A'}</span>
              </div>
            </div>

            {device.description && (
              <div className="space-y-2 pt-4">
                <h3 className="font-semibold text-base">Description</h3>
                <div className="prose prose-sm dark:prose-invert max-w-none bg-muted/50 p-4 rounded-md">
                  <p className="whitespace-pre-wrap">{device.description}</p>
                </div>
              </div>
            )}
        </CardContent>
      </Card>

      <style jsx global>{`
        @media print {
            body { background: white; }
            main { padding: 0; }
        }
      `}</style>
    </main>
  );
}
