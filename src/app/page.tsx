
'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Wrench, FileText, Image as ImageIcon, DollarSign, Upload, Settings } from "lucide-react";
import Link from "next/link";
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { BrandingDialog } from '@/components/branding-dialog';
import { useBranding } from '@/contexts/branding-context';

const LOGO_STORAGE_KEY = 'company-logo';

export default function Home() {
  const [logo, setLogo] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [isBrandingDialogOpen, setIsBrandingDialogOpen] = useState(false);
  const { branding, loading } = useBranding();

  useEffect(() => {
    const storedLogo = localStorage.getItem(LOGO_STORAGE_KEY);
    if (storedLogo) {
      setLogo(storedLogo);
    }
  }, []);

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        localStorage.setItem(LOGO_STORAGE_KEY, base64String);
        setLogo(base64String);
        toast({
          title: "Logo Updated",
          description: "Your company logo has been successfully updated.",
        });
        window.dispatchEvent(new Event('storage'));
      };
      reader.readAsDataURL(file);
    } else {
      toast({
        title: "Invalid File",
        description: "Please select a valid image file.",
        variant: "destructive",
      });
    }
  };

  const features = [
    {
      title: "Client Data",
      description: "Manage your client information.",
      href: "/client-data",
      icon: <Users className="w-8 h-8 text-primary" />,
    },
    {
      title: "Engineer Data",
      description: "Access and manage engineer data.",
      href: "/engineer-data",
      icon: <Wrench className="w-8 h-8 text-primary" />,
    },
    {
      title: "Report Data",
      description: "Create and manage reports.",
      href: "/report-data",
      icon: <FileText className="w-8 h-8 text-primary" />,
    },
    {
      title: "Expense Report",
      description: "Track job-related expenses.",
      href: "/expense-report",
      icon: <DollarSign className="w-8 h-8 text-primary" />,
    },
    {
      title: "General Collection",
      description: "View the general collection.",
      href: "/gallery",
      icon: <ImageIcon className="w-8 h-8 text-primary" />,
    },
  ];

  return (
    <>
      <BrandingDialog isOpen={isBrandingDialogOpen} onClose={() => setIsBrandingDialogOpen(false)} />
      <main className="flex-1 p-6 md:p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div className="flex items-center gap-4">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleLogoUpload}
              accept="image/*"
              className="hidden"
            />
            <div
              className="w-20 h-20 flex items-center justify-center bg-muted rounded-md cursor-pointer hover:bg-muted/80 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              title="Click to upload logo"
            >
              {logo ? (
                <Image
                  src={logo}
                  alt="Company Logo"
                  width={80}
                  height={80}
                  className="rounded-md object-contain"
                />
              ) : (
                <Upload className="w-8 h-8 text-muted-foreground" />
              )}
            </div>
            <div className="flex items-center gap-2">
              {!loading && (
                <h1 
                  className="font-headline tracking-tight"
                  style={{
                    fontSize: `${branding.fontSize}px`,
                    color: branding.color,
                    fontFamily: branding.fontFamily,
                  }}
                >
                  {branding.text}
                </h1>
              )}
              <Button variant="ghost" size="icon" onClick={() => setIsBrandingDialogOpen(true)}>
                <Settings className="h-5 w-5 text-muted-foreground" />
                <span className="sr-only">Customize Branding</span>
              </Button>
            </div>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {features.map((feature) => (
            <Link 
              href={feature.href} 
              key={feature.href} 
              className="focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-lg"
            >
              <Card className="hover:shadow-lg transition-shadow duration-300 h-full">
                <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-2">
                  <div className="bg-primary/10 p-3 rounded-full">
                    {feature.icon}
                  </div>
                  <CardTitle className="font-headline text-xl text-primary">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
