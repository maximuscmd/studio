import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function DynamicPage({ params }: { params: { slug: string } }) {
  return (
    <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
      <div className="space-y-4 max-w-md w-full">
        <h1 className="font-headline text-4xl font-bold tracking-tight">
          Dynamic Page
        </h1>
        <div className="p-4 bg-muted rounded-md break-words">
          <p className="text-2xl font-mono text-muted-foreground">
            {params.slug}
          </p>
        </div>
        <p className="text-lg text-muted-foreground">
          This is a dynamically generated page.
        </p>
        <Button asChild>
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      </div>
    </main>
  );
}
