
'use client';

import type { Engineer } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, User, Briefcase, Mail, Phone, MapPin, Eye, Loader2, Building } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { formatWhatsAppLink } from '@/lib/utils';
import { useState, useCallback } from 'react';
import { useEngineers } from '@/contexts/engineer-context';

interface EngineerCardProps {
  engineer: Engineer;
  isSelected: boolean;
  onSelectChange: (engineerId: string) => void;
}

export function EngineerCard({ engineer, isSelected, onSelectChange }: EngineerCardProps) {
  const { toast } = useToast();
  const { deleteEngineer } = useEngineers();
  const [isDeleting, setIsDeleting] = useState(false);
  const engineerName = `${engineer.firstName} ${engineer.lastName || ''}`;

  const handleDelete = useCallback(async () => {
    if (confirm(`Are you sure you want to delete ${engineerName}?`)) {
       setIsDeleting(true);
       try {
        await deleteEngineer(engineer.id);
        toast({ title: "Engineer Deleted", description: `${engineerName} has been successfully deleted.` });
      } catch (error) {
        // Error toast is handled by context
        console.error("Error deleting engineer: ", error);
      }
    }
  }, [engineer, engineerName, deleteEngineer, toast]);

  return (
    <Card className="flex flex-col justify-between hover:shadow-lg transition-shadow duration-300 relative">
       <div className="absolute top-4 left-4 z-10">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onSelectChange(engineer.id)}
          aria-label={`Select ${engineerName}`}
        />
      </div>
      <div id={`engineer-card-${engineer.id}`} className="flex flex-col flex-grow">
        <CardHeader className="pt-12">
            <CardTitle className="flex items-start gap-2 hover:underline">
                <Link href={`/engineer-data/${engineer.id}`} className="flex items-start gap-2">
                    <User className="h-6 w-6 text-muted-foreground mt-1" />
                    <span className="flex-1">{engineerName}</span>
                </Link>
            </CardTitle>
           {engineer.code && <p className="text-sm text-muted-foreground ml-8 -mt-1">{engineer.code}</p>}
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2 flex-grow">
           {engineer.companyName && (
             <p className="flex items-center gap-2 font-semibold text-foreground">
                <Building className="h-4 w-4 text-muted-foreground" />
                {engineer.companyName}
            </p>
            )}
           {engineer.specialization && (
             <p className="flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                {engineer.specialization}
            </p>
            )}
           <div>
            {engineer.email && (
              <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {engineer.email}</p>
            )}
            {engineer.phone && (
              <a href={formatWhatsAppLink(engineer.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                <Phone className="h-4 w-4" /> {engineer.phone}
              </a>
            )}
             {engineer.address && (
              <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {engineer.address}</p>
            )}
           </div>
        </CardContent>
         <CardFooter className="flex justify-end gap-2 !p-3 !pt-0 mt-4">
            <Button variant="outline" size="sm" asChild>
                <Link href={`/engineer-data/${engineer.id}`}>
                <Eye className="mr-2 h-4 w-4" />
                Preview
                </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
                <Link href={`/engineer-data/${engineer.id}/edit`}>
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
