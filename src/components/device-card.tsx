
'use client';

import type { Device } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, HardDrive, Building, MapPin, Hash, Eye, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { useState } from 'react';

interface DeviceCardProps {
  device: Device;
  isSelected: boolean;
  onSelectChange: (deviceId: string, isSelected: boolean) => void;
}

export function DeviceCard({ device, isSelected, onSelectChange }: DeviceCardProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete ${device.name}?`)) {
      setIsDeleting(true);
      try {
        const deviceDocRef = doc(db, 'devices', device.id);
        await deleteDoc(deviceDocRef);
        toast({ title: "Device Deleted", description: `${device.name} has been successfully deleted.` });
      } catch (error) {
        toast({ title: "Error", description: `Failed to delete ${device.name}.`, variant: "destructive" });
        console.error("Error deleting device: ", error);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <Card className="flex flex-col justify-between hover:shadow-lg transition-shadow duration-300 relative">
       <div className="absolute top-4 left-4 z-10">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectChange(device.id, !!checked)}
          aria-label={`Select ${device.name}`}
        />
      </div>
      <div id={`device-card-${device.id}`} className="flex flex-col flex-grow">
        <CardHeader className="pt-12">
          <CardTitle className="flex items-start gap-2 hover:underline">
             <Link href={`/device-data/${device.id}`} className="flex items-start gap-2">
                <HardDrive className="h-6 w-6 text-muted-foreground mt-1" />
                <span className="flex-1">{device.name}</span>
            </Link>
          </CardTitle>
           {device.serialNumber && <p className="text-sm text-muted-foreground ml-8 -mt-1 flex items-center gap-1"><Hash className="h-3 w-3" />{device.serialNumber}</p>}
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2 flex-grow">
            {device.clientName && (
              <p className="flex items-center gap-2 font-semibold text-foreground"><Building className="h-4 w-4 text-muted-foreground" /> {device.clientName}</p>
            )}
            {device.location && (
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {device.location}</p>
            )}
            {(device.brand || device.type || device.model) && (
              <p className="text-sm text-muted-foreground">
                {device.brand || ''} {device.type || ''} {device.model || ''}
              </p>
            )}
        </CardContent>
        <CardFooter className="flex justify-end gap-2 !p-3 !pt-0 mt-4">
            <Button variant="outline" size="sm" asChild>
                <Link href={`/device-data/${device.id}`}>
                <Eye className="mr-2 h-4 w-4" />
                Preview
                </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
                <Link href={`/device-data/${device.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
                </Link>
            </Button>
            <Button 
                variant="destructive" 
                size="sm" 
                onClick={handleDelete}
                disabled={isDeleting}
            >
                {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                Delete
            </Button>
        </CardFooter>
      </div>
    </Card>
  );
}
