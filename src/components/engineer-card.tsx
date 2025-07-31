
'use client';

import type { Engineer } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, User, Briefcase, Mail, Phone, MapPin, Eye, Loader2, Building, Send } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { formatWhatsAppLink } from '@/lib/utils';
import { useState, useCallback } from 'react';
import { useEngineers } from '@/contexts/engineer-context';
import { useAuth } from '@/contexts/auth-context';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface EngineerCardProps {
  engineer: Engineer;
}

export function EngineerCard({ engineer }: EngineerCardProps) {
  const { toast } = useToast();
  const { deleteEngineer } = useEngineers();
  const { isAdmin } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSendCredentialsOpen, setIsSendCredentialsOpen] = useState(false);
  const engineerName = `${engineer.firstName} ${engineer.lastName || ''}`;

  const handleDelete = useCallback(async () => {
    if (confirm(`Are you sure you want to delete ${engineerName}?`)) {
       setIsDeleting(true);
       try {
        await deleteEngineer(engineer.id);
        toast({ title: "Engineer Deleted", description: `${engineerName} has been successfully deleted.` });
      } catch (error) {
        console.error("Error deleting engineer: ", error);
      }
    }
  }, [engineer, engineerName, deleteEngineer, toast]);

  const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/auth/technician` : '';
  const credentialMessage = `Hello ${engineer.firstName},\n\nWelcome aboard! You have successfully joined us. Here are your credentials to access our portal:\n\nUsername: ${engineer.username}\nSecurity Code: ${engineer.securityCode}\n\nPlease keep this information secure.\n\nYou can access the portal here: ${portalUrl}`;

  return (
    <>
      <Card className="flex flex-col justify-between hover:shadow-lg transition-shadow duration-300 relative">
        <div id={`engineer-card-${engineer.id}`} className="flex flex-col flex-grow">
          <CardHeader className="pt-6">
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
              <Button variant="outline" size="icon" asChild>
                  <Link href={`/engineer-data/${engineer.id}`}>
                      <Eye className="h-4 w-4" />
                      <span className="sr-only">Preview</span>
                  </Link>
              </Button>
              {isAdmin && (
                <>
                    <Button variant="secondary" size="icon" asChild>
                        <Link href={`/engineer-data/${engineer.id}/edit`}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                        </Link>
                    </Button>
                     <Button variant="secondary" size="icon" onClick={() => setIsSendCredentialsOpen(true)} disabled={!engineer.phone}>
                        <Send className="h-4 w-4" />
                        <span className="sr-only">Send Credentials</span>
                    </Button>
                    <Button 
                        variant="destructive" 
                        size="icon" 
                        onClick={handleDelete}
                        disabled={isDeleting}
                    >
                        {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        <span className="sr-only">Delete</span>
                    </Button>
                </>
              )}
          </CardFooter>
        </div>
      </Card>
      
      {isAdmin && (
        <AlertDialog open={isSendCredentialsOpen} onOpenChange={setIsSendCredentialsOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Send Credentials to {engineerName}</AlertDialogTitle>
                    <AlertDialogDescription>
                       Review the login details below before sending them to the engineer via WhatsApp.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="my-4 p-4 bg-muted rounded-md text-sm space-y-2">
                    <p><strong className="font-medium">Username:</strong> {engineer.username}</p>
                    <p><strong className="font-medium">Security Code:</strong> {engineer.securityCode}</p>
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    {engineer.phone && (
                        <a href={formatWhatsAppLink(engineer.phone, credentialMessage)} target="_blank" rel="noopener noreferrer" onClick={() => setIsSendCredentialsOpen(false)}>
                            <AlertDialogAction>
                                <Send className="mr-2 h-4 w-4" /> Send to WhatsApp
                            </AlertDialogAction>
                        </a>
                    )}
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
