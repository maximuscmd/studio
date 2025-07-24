
'use client';

import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Wrench, FileText, Image as ImageIcon, DollarSign, Upload, ShieldCheck, LogOut } from "lucide-react";
import Link from "next/link";
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { BrandingDialog } from '@/components/branding-dialog';
import { useBranding } from '@/contexts/branding-context';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [isBrandingDialogOpen, setIsBrandingDialogOpen] = useState(false);
  const { branding, logo, setLogo, loading: brandingLoading } = useBranding();
  const { authenticatedTechnician, logout } = useAuth();

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setLogo(base64String);
        toast({
          title: "Logo Updated",
          description: "Your company logo has been successfully updated.",
        });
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

  const handleLogout = () => {
    logout();
    router.push('/');
  }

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
    {
      title: "Technician Login",
      description: "Access for field technicians.",
      href: "/auth/technician",
      icon: <ShieldCheck className="w-8 h-8 text-primary" />,
    },
  ];

  if (authenticatedTechnician) {
    return (
       <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center">
         <div className="w-full max-w-md text-center">
          <div className="mb-8">
            <h1 className="text-3xl font-bold">Welcome, {authenticatedTechnician.firstName}!</h1>
            <p className="text-muted-foreground">Ready to start your work report?</p>
          </div>
          <Card className="hover:shadow-lg transition-shadow">
            <Link href="/report-data/new">
              <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2">
                  <FileText className="w-6 h-6" /> Create New Report
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p>Click here to start filling out a new service report for your client visit.</p>
              </CardContent>
            </Link>
          </Card>
          <Button variant="outline" onClick={handleLogout} className="mt-8">
              <LogOut className="mr-2 h-4 w-4" /> Logout
          </Button>
         </div>
       </main>
    );
  }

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
              {!brandingLoading && (
                <h1 
                  onClick={() => setIsBrandingDialogOpen(true)}
                  className="font-headline tracking-tight cursor-pointer hover:opacity-80 transition-opacity"
                  title="Customize Branding"
                  style={{
                    fontSize: `${branding.fontSize}px`,
                    color: branding.color,
                    fontFamily: `'${branding.fontFamily}', sans-serif`,
                  }}
                >
                  {branding.text}
                </h1>
              )}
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
