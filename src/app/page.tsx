
'use client';

import { useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Wrench, FileText, Image as ImageIcon, DollarSign, Upload, ShieldCheck, LogOut, FileArchive, ListChecks } from "lucide-react";
import Link from "next/link";
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { BrandingDialog } from '@/components/branding-dialog';
import { useBranding } from '@/contexts/branding-context';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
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
    router.push('/auth/technician');
  }

  const adminFeatures = [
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
      title: "Perbaikan & Perawatan",
      description: "Kelola jadwal dan riwayat perbaikan.",
      href: "/maintenance",
      icon: <ListChecks className="w-8 h-8 text-primary" />,
    },
     {
      title: "Technician Login",
      description: "Login page for technicians.",
      href: "/auth/technician",
      icon: <ShieldCheck className="w-8 h-8 text-primary" />,
    },
    {
      title: "General Collection",
      description: "View the general collection.",
      href: "/gallery",
      icon: <ImageIcon className="w-8 h-8 text-primary" />,
    },
  ];

  const technicianFeatures = [
     {
      title: "Create New Report",
      description: "Start a new service report.",
      href: "/report-data/new",
      icon: <FileText className="w-8 h-8 text-primary" />,
    },
    {
      title: "Client Data",
      description: "View and manage clients.",
      href: "/client-data",
      icon: <Users className="w-8 h-8 text-primary" />,
    },
    {
      title: "View Reports",
      description: "Browse existing reports.",
      href: "/report-data",
      icon: <FileArchive className="w-8 h-8 text-primary" />,
    },
    {
      title: "Expense Report",
      description: "Track job-related expenses.",
      href: "/expense-report",
      icon: <DollarSign className="w-8 h-8 text-primary" />,
    },
  ];

  const features = authenticatedTechnician ? technicianFeatures : adminFeatures;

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
           {authenticatedTechnician && (
             <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-semibold">Welcome, {authenticatedTechnician.firstName}!</p>
                <p className="text-sm text-muted-foreground">Ready to start your day?</p>
              </div>
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" /> Logout
              </Button>
            </div>
           )}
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
