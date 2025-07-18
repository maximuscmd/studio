
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { type Engineer } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Pencil, User, Mail, Phone, MapPin, Briefcase, Code } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhatsAppLink } from '@/lib/utils';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function EngineerPreviewPage() {
  const params = useParams();
  const router = useRouter();
  const [engineer, setEngineer] = useState<Engineer | null>(null);
  const [loading, setLoading] = useState(true);

  const engineerId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    if (!engineerId) {
        setLoading(false);
        return;
    }
    const fetchEngineer = async () => {
        try {
            const engineerDocRef = doc(db, 'engineers', engineerId);
            const engineerDoc = await getDoc(engineerDocRef);
            if (engineerDoc.exists()) {
              setEngineer({ id: engineerDoc.id, ...engineerDoc.data() } as Engineer);
            } else {
              setEngineer(null);
            }
        } catch (error) {
            console.error("Error fetching engineer:", error);
            setEngineer(null);
        } finally {
            setLoading(false);
        }
    }
    fetchEngineer();
  }, [engineerId]);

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

  if (!engineer) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <User className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Engineer Not Found</h1>
        <p className="text-muted-foreground mb-4">The engineer you are looking for does not exist or has been deleted.</p>
        <Button asChild>
          <Link href="/engineer-data">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Engineer List
          </Link>
        </Button>
      </main>
    );
  }
  
  const engineerName = `${engineer.firstName} ${engineer.lastName || ''}`;

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/engineer-data">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to engineer list</span>
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Engineer Preview</h1>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button asChild>
            <Link href={`/engineer-data/${engineer.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>

      <Card id="print-area" className="print:shadow-none print:border-none">
        <CardHeader className="flex-row items-start gap-4">
            <div className="bg-primary/10 p-3 rounded-md print:hidden">
                <User className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
                <CardTitle className="text-2xl">{engineerName}</CardTitle>
                 <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                    {engineer.code && <span className="flex items-center gap-1"><Code className="h-4 w-4" /> {engineer.code}</span>}
                </CardDescription>
            </div>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground space-y-1">
                {engineer.specialization && <p className="flex items-center gap-2 text-base text-foreground"><Briefcase className="h-4 w-4 text-muted-foreground" /> {engineer.specialization}</p>}
                {engineer.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {engineer.email}</p>}
                {engineer.phone && 
                    <a href={formatWhatsAppLink(engineer.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                        <Phone className="h-4 w-4" /> {engineer.phone}
                    </a>
                }
                {engineer.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {engineer.address}</p>}
            </div>
        </CardContent>
      </Card>

      <style jsx global>{`
        @media print {
            body {
                background: white;
            }
            main {
                padding: 0;
            }
        }
      `}</style>
    </main>
  );
}
