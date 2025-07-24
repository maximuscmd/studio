
import Link from 'next/link';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home } from 'lucide-react';

export default function GalleryPage() {
  return (
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Link href="/dashboard" passHref>
              <Button variant="outline" size="icon">
                <Home className="h-4 w-4" />
                <span className="sr-only">Home</span>
              </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">General Collection</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General Collection</CardTitle>
          <CardDescription>A collection of memorable moments.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div className="relative aspect-square">
                <Image 
                    src="https://placehold.co/600x600.png"
                    alt="Placeholder image" 
                    fill
                    className="rounded-md object-cover"
                    data-ai-hint="gallery photo"
                />
            </div>
            <div className="relative aspect-square">
                <Image 
                    src="https://placehold.co/600x600.png"
                    alt="Placeholder image" 
                    fill
                    className="rounded-md object-cover"
                    data-ai-hint="company event"
                />
            </div>
             <div className="relative aspect-square">
                <Image 
                    src="https://placehold.co/600x600.png"
                    alt="Placeholder image" 
                    fill
                    className="rounded-md object-cover"
                    data-ai-hint="team picture"
                />
            </div>
             <div className="relative aspect-square">
                <Image 
                    src="https://placehold.co/600x600.png"
                    alt="Placeholder image" 
                    fill
                    className="rounded-md object-cover"
                    data-ai-hint="office workspace"
                />
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
