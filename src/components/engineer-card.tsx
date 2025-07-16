'use client';

import type { Engineer } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreVertical, Pencil, Trash2, Printer, Mail, Phone, User, Briefcase, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { formatWhatsAppLink } from '@/lib/utils';
import { useLocalStorage } from '@/hooks/use-local-storage';

interface EngineerCardProps {
  engineer: Engineer;
  isSelected: boolean;
  onSelectChange: (engineerId: string, isSelected: boolean) => void;
  onEngineerDeleted: (deletedEngineerIds: string[]) => void;
}

export function EngineerCard({ engineer, isSelected, onSelectChange, onEngineerDeleted }: EngineerCardProps) {
  const { toast } = useToast();
  const [engineers, setEngineers] = useLocalStorage<Engineer[]>('engineers', []);
  const engineerName = `${engineer.firstName} ${engineer.lastName || ''}`;

  const handlePrint = () => {
    // Re-using the client print logic for simplicity, adapted for engineer.
    const printWindow = window.open('', '', 'height=800,width=800');
    if (printWindow) {
      printWindow.document.write('<html><head><title>Print Engineer</title>');
      printWindow.document.write(`
        <style>
          body { font-family: sans-serif; padding: 20px; }
          .card { border: 1px solid #ccc; border-radius: 8px; padding: 15px; margin-bottom: 20px; }
          h2 { margin-top: 0; }
          p { margin: 5px 0; }
        </style>
      `);
      printWindow.document.write('</head><body>');
      printWindow.document.write(document.getElementById(`engineer-card-${engineer.id}`)?.innerHTML || '');
      printWindow.document.write('</body></html>');
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    }
  };

  const handleDelete = () => {
    if (confirm(`Are you sure you want to delete ${engineerName}?`)) {
      setEngineers(engineers.filter(e => e.id !== engineer.id));
      toast({ title: "Engineer Deleted", description: `${engineerName} has been successfully deleted.` });
      onEngineerDeleted([engineer.id]);
    }
  };

  return (
    <Card className="flex flex-col justify-between hover:shadow-lg transition-shadow duration-300 relative">
       <div className="absolute top-4 right-4 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={handlePrint}>
              <Printer className="mr-2 h-4 w-4" />
              <span>Print</span>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
               <Link href={`/engineer-data/${engineer.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                <span>Edit</span>
               </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleDelete} className="text-destructive">
              <Trash2 className="mr-2 h-4 w-4" />
              <span>Delete</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
       <div className="absolute top-4 left-4 z-10">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectChange(engineer.id, !!checked)}
          aria-label={`Select ${engineerName}`}
        />
      </div>
      <div id={`engineer-card-${engineer.id}`}>
        <CardHeader className="pt-12">
          <CardTitle className="flex items-start gap-2">
            <User className="h-6 w-6 text-muted-foreground mt-1" />
            <span className="flex-1">{engineerName}</span>
          </CardTitle>
           {engineer.code && <p className="text-sm text-muted-foreground ml-8 -mt-1">{engineer.code}</p>}
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
           {engineer.specialization && (
             <p className="flex items-center gap-2 font-semibold text-foreground">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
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
      </div>
    </Card>
  );
}